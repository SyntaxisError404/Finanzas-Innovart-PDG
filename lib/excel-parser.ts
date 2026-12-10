import * as XLSX from 'xlsx';
import type {
  CuentaDivisaResumen,
  EstadoPago,
  GastoOperativo,
  OtroIngreso,
  PagoIntegrante,
  PeriodoTrimestre,
  ReporteFinanciero,
} from './types';
import { detectTrimestreFromPeriodo } from './trimesters';

function normalizeText(value: unknown): string {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

function parseMoney(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.round(value * 100) / 100;
  }
  const raw = String(value ?? '').trim();
  if (!raw) return 0;

  // Extraer solo el bloque numérico (evita arrastrar el punto final de "Bs.")
  const numericMatch = raw.match(/-?\d[\d.,]*/);
  if (!numericMatch) return 0;

  let cleaned = numericMatch[0].replace(/[.,]+$/, '');
  if (!cleaned) return 0;

  const lastComma = cleaned.lastIndexOf(',');
  const lastDot = cleaned.lastIndexOf('.');

  if (lastComma > -1 && lastDot > -1) {
    // El último separador define el decimal (ej. 4,440.00 vs 4.440,00)
    if (lastComma > lastDot) {
      cleaned = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      cleaned = cleaned.replace(/,/g, '');
    }
  } else if (lastComma > -1) {
    const afterComma = cleaned.length - lastComma - 1;
    if (afterComma === 2 || afterComma === 1) {
      cleaned = cleaned.replace(',', '.');
    } else {
      cleaned = cleaned.replace(/,/g, '');
    }
  }

  const parsed = parseFloat(cleaned);
  return Number.isFinite(parsed) ? Math.round(parsed * 100) / 100 : 0;
}

function parsePercent(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    // En Excel, 1.5% suele almacenarse como 0.015
    const pct = value <= 1 ? value * 100 : value;
    return Math.round(pct * 10) / 10;
  }
  const raw = String(value ?? '').trim();
  if (!raw) return null;
  const num = parseMoney(raw.replace('%', ''));
  return Number.isFinite(num) ? Math.round(num * 10) / 10 : null;
}

function formatCedula(value: unknown): string {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return Math.trunc(value).toLocaleString('en-US');
  }
  const str = String(value ?? '').trim();
  if (!str) return '';
  if (/^\d{6,9}$/.test(str)) {
    return Number(str).toLocaleString('en-US');
  }
  return str;
}

function parseExcelDate(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;

  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }

  if (typeof value === 'number' && value > 25000 && value < 75000) {
    const parsed = XLSX.SSF.parse_date_code(value);
    if (parsed && parsed.y && parsed.m && parsed.d) {
      const y = String(parsed.y).padStart(4, '0');
      const m = String(parsed.m).padStart(2, '0');
      const d = String(parsed.d).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
  }

  const text = String(value).trim();
  if (!text) return null;
  return text;
}

function sheetToRows(sheet: XLSX.WorkSheet): unknown[][] {
  return XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    raw: true,
    defval: '',
  }) as unknown[][];
}

function findSheetByKeywords(
  workbook: XLSX.WorkBook,
  keywords: string[],
  fallbackIndex: number
): XLSX.WorkSheet | null {
  for (const name of workbook.SheetNames) {
    const norm = normalizeText(name);
    if (keywords.some((kw) => norm.includes(kw))) {
      return workbook.Sheets[name];
    }
  }
  const fallbackName = workbook.SheetNames[fallbackIndex];
  return fallbackName ? workbook.Sheets[fallbackName] : null;
}

function findMetadataText(rows: unknown[][]): {
  titulo: string;
  subtitulo: string;
  periodo: string;
} {
  let titulo = 'PROYECTO INNOVART — GESTIÓN FINANCIERA';
  let subtitulo = 'Relación de aportes de integrantes y control de caja';
  let periodo = 'Período actualizado desde Excel';

  for (let r = 0; r < Math.min(8, rows.length); r++) {
    for (const cell of rows[r]) {
      const text = String(cell ?? '').trim();
      if (!text) continue;
      const norm = normalizeText(text);
      if (norm.includes('proyecto') || norm.includes('innovart')) {
        if (!norm.includes('periodo')) {
          titulo = text;
        }
      }
      if (norm.includes('relacion de aportes') || norm.includes('ejecucion presupuestaria')) {
        subtitulo = text;
      }
      if (norm.includes('periodo:') || norm.includes('unitec') || /\b20\d{2}\b/.test(norm)) {
        if (norm.includes('periodo:') || norm.includes('unitec')) {
          periodo = text.replace(/^per[ií]odo:\s*/i, '').trim();
        }
      }
    }
  }

  return { titulo, subtitulo, periodo };
}

function findSaldoInicial(rows: unknown[][]): number | null {
  for (let r = 0; r < Math.min(14, rows.length); r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const norm = normalizeText(row[c]);
      if (norm.includes('saldo inicial')) {
        // Caso 1: valor en la columna derecha (ej. Relación de Gastos B7 -> C7)
        for (let k = c + 1; k < Math.min(row.length, c + 4); k++) {
          const val = parseMoney(row[k]);
          if (val > 0) return val;
        }
        // Caso 2: valor en la fila siguiente bajo la misma columna (ej. Relación de Pagos B9 -> B10)
        if (r + 1 < rows.length) {
          const valBelow = parseMoney(rows[r + 1][c]);
          if (valBelow > 0) return valBelow;
        }
      }
    }
  }
  return null;
}

function parsePagosSheet(sheet: XLSX.WorkSheet | null): {
  pagos: PagoIntegrante[];
  otrosIngresos: OtroIngreso[];
  saldoInicial: number | null;
  meta: { titulo: string; subtitulo: string; periodo: string };
} {
  if (!sheet) {
    return {
      pagos: [],
      otrosIngresos: [],
      saldoInicial: null,
      meta: {
        titulo: 'PROYECTO INNOVART — GESTIÓN FINANCIERA',
        subtitulo: 'Relación de aportes de integrantes y control de caja',
        periodo: 'Cargado desde Excel',
      },
    };
  }

  const rows = sheetToRows(sheet);
  const meta = findMetadataText(rows);
  const saldoInicial = findSaldoInicial(rows);

  // Buscar fila de encabezado de pagos
  let headerRowIdx = -1;
  const colMap: Record<string, number> = {};

  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    const norms = row.map((cell) => normalizeText(cell));
    const hasNombre = norms.some((n) => n === 'nombre' || n.includes('integrante'));
    const hasMonto = norms.some((n) => n.includes('monto'));
    const hasCedula = norms.some((n) => n === 'c.i.' || n === 'ci' || n.includes('cedula'));

    if ((hasNombre && hasMonto) || (hasCedula && hasMonto)) {
      headerRowIdx = r;
      norms.forEach((n, idx) => {
        if (n === '#' || n === 'no' || n === 'nro') colMap.num = idx;
        else if (n === 'c.i.' || n === 'ci' || n.includes('cedula')) colMap.ci = idx;
        else if (n === 'nombre' || n === 'nombres') colMap.nombre = idx;
        else if (n === 'apellido' || n === 'apellidos') colMap.apellido = idx;
        else if (n.includes('correo') || n.includes('email')) colMap.correo = idx;
        else if (n.includes('monto') || n.includes('aporte')) colMap.monto = idx;
        else if (n.includes('estado') || n.includes('estatus')) colMap.estado = idx;
        else if (n.includes('fecha')) colMap.fecha = idx;
        else if (n.includes('calificacion') || n.includes('nota')) colMap.calificacion = idx;
      });
      break;
    }
  }

  if (headerRowIdx === -1) {
    return { pagos: [], otrosIngresos: [], saldoInicial, meta };
  }

  const pagos: PagoIntegrante[] = [];
  const otrosIngresos: OtroIngreso[] = [];
  for (let r = headerRowIdx + 1; r < rows.length; r++) {
    const row = rows[r];
    const firstNonEmpty = row.find((cell) => String(cell ?? '').trim() !== '');
    const firstNorm = normalizeText(firstNonEmpty);

    if (!firstNonEmpty) continue;
    if (
      firstNorm.startsWith('total') ||
      firstNorm.startsWith('nota:') ||
      firstNorm.startsWith('resumen')
    ) {
      break;
    }

    const nombre = colMap.nombre !== undefined ? String(row[colMap.nombre] ?? '').trim() : '';
    const apellido =
      colMap.apellido !== undefined ? String(row[colMap.apellido] ?? '').trim() : '';
    const cedula = colMap.ci !== undefined ? formatCedula(row[colMap.ci]) : '';
    const correo =
      colMap.correo !== undefined ? String(row[colMap.correo] ?? '').trim() : '';
    const montoBs =
      colMap.monto !== undefined ? parseMoney(row[colMap.monto]) : 0;

    // Si no tiene persona ni cédula pero sí tiene monto, es un ingreso adicional (USDT, intereses, etc.)
    if (!nombre && !apellido && !cedula) {
      if (montoBs > 0) {
        const rawEstadoText =
          colMap.estado !== undefined ? String(row[colMap.estado] ?? '').trim() : '';
        const descripcion =
          correo || rawEstadoText || `Ingreso adicional #${otrosIngresos.length + 1}`;
        const numeroRaw = colMap.num !== undefined ? Number(row[colMap.num]) : NaN;
        const numero =
          Number.isFinite(numeroRaw) && numeroRaw > 0
            ? numeroRaw
            : pagos.length + otrosIngresos.length + 1;

        otrosIngresos.push({
          id: `otro-ingreso-${numero}-${otrosIngresos.length + 1}`,
          numero,
          descripcion,
          montoBs,
        });
      }
      continue;
    }

    const rawEstado =
      colMap.estado !== undefined ? normalizeText(row[colMap.estado]) : '';
    const estado: EstadoPago =
      rawEstado.includes('pend') || rawEstado.includes('moros') || montoBs <= 0
        ? 'Pendiente'
        : 'Pagado';

    const fechaPago =
      colMap.fecha !== undefined ? parseExcelDate(row[colMap.fecha]) : null;

    const rawCalif =
      colMap.calificacion !== undefined ? row[colMap.calificacion] : '';
    const parsedCalif =
      rawCalif !== '' && rawCalif !== null && rawCalif !== undefined
        ? Number(rawCalif)
        : null;

    const numeroRaw = colMap.num !== undefined ? Number(row[colMap.num]) : NaN;
    const numero = Number.isFinite(numeroRaw) && numeroRaw > 0 ? numeroRaw : pagos.length + 1;

    pagos.push({
      id: `pago-${numero}-${pagos.length + 1}`,
      numero,
      cedula,
      nombre,
      apellido,
      correo,
      montoBs,
      estado,
      fechaPago,
      calificacion:
        parsedCalif !== null && Number.isFinite(parsedCalif) ? parsedCalif : null,
    });
  }

  return { pagos, otrosIngresos, saldoInicial, meta };
}

function parseCuentasDivisaExtra(rows: unknown[][]): CuentaDivisaResumen[] {
  const result: CuentaDivisaResumen[] = [];
  for (let r = 0; r < rows.length; r++) {
    const titleCell = rows[r].find((c) => {
      const n = normalizeText(c);
      return (
        n.includes('cuadre de cuenta usdt') ||
        n.includes('cuadre de caja en divisa') ||
        n.includes('implementos disponibles')
      );
    });
    if (!titleCell) continue;

    const titulo = String(titleCell).trim();
    let montoInicialUsd = 0;
    let gastosUsd = 0;
    let saldoNetoUsd = 0;

    for (let k = r + 1; k < Math.min(rows.length, r + 5); k++) {
      const subRow = rows[k];
      const labelCell = subRow.find((c) => String(c ?? '').trim() !== '');
      if (!labelCell) continue;
      const labelNorm = normalizeText(labelCell);

      const amountCell = subRow.find(
        (c, idx) =>
          idx > subRow.indexOf(labelCell) &&
          (typeof c === 'number' || /^\$?\s*[\d.,-]+/.test(String(c ?? '').trim()))
      );
      const val = amountCell !== undefined ? parseMoney(amountCell) : 0;

      if (labelNorm.startsWith('(+)')) montoInicialUsd = val;
      else if (labelNorm.startsWith('(-)')) gastosUsd = val;
      else if (labelNorm.startsWith('(=)')) saldoNetoUsd = val;
    }

    if (montoInicialUsd > 0 || saldoNetoUsd > 0) {
      result.push({
        titulo,
        montoInicialUsd,
        gastosUsd,
        saldoNetoUsd:
          saldoNetoUsd || Math.round((montoInicialUsd - gastosUsd) * 100) / 100,
      });
    }
  }
  return result;
}

function parseGastosSheet(sheet: XLSX.WorkSheet | null): {
  gastos: GastoOperativo[];
  saldoInicial: number | null;
  cuentasDivisa: CuentaDivisaResumen[];
} {
  if (!sheet) return { gastos: [], saldoInicial: null, cuentasDivisa: [] };

  const rows = sheetToRows(sheet);
  const saldoInicial = findSaldoInicial(rows);
  const cuentasDivisa = parseCuentasDivisaExtra(rows);

  let headerRowIdx = -1;
  const colMap: Record<string, number> = {};

  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    const norms = row.map((cell) => normalizeText(cell));
    const hasConcepto = norms.some(
      (n) => n.includes('concepto') || n.includes('descripcion')
    );
    const hasMonto = norms.some((n) => n.includes('monto'));

    if (hasConcepto && hasMonto) {
      headerRowIdx = r;
      norms.forEach((n, idx) => {
        if (n === '#' || n === 'no' || n === 'nro') colMap.num = idx;
        else if (n.includes('concepto') || n.includes('descripcion'))
          colMap.concepto = idx;
        else if (n.includes('monto')) colMap.monto = idx;
        else if (n.includes('%') || n.includes('porcentaje')) colMap.porcentaje = idx;
        else if (n.includes('fecha')) colMap.fecha = idx;
      });
      break;
    }
  }

  if (headerRowIdx === -1) {
    return { gastos: [], saldoInicial, cuentasDivisa };
  }

  const rawGastos: Omit<GastoOperativo, 'porcentaje'>[] = [];
  const rawPercents: (number | null)[] = [];

  for (let r = headerRowIdx + 1; r < rows.length; r++) {
    const row = rows[r];
    const firstNonEmpty = row.find((cell) => String(cell ?? '').trim() !== '');
    const firstNorm = normalizeText(firstNonEmpty);

    if (!firstNonEmpty) continue;
    if (
      firstNorm.startsWith('total') ||
      firstNorm.startsWith('cuadre') ||
      firstNorm.startsWith('(+)')
    ) {
      break;
    }

    const concepto =
      colMap.concepto !== undefined
        ? String(row[colMap.concepto] ?? '').trim()
        : '';
    if (!concepto || normalizeText(concepto).startsWith('total')) continue;

    const montoBs =
      colMap.monto !== undefined ? parseMoney(row[colMap.monto]) : 0;
    const numeroRaw = colMap.num !== undefined ? Number(row[colMap.num]) : NaN;
    const numero =
      Number.isFinite(numeroRaw) && numeroRaw > 0
        ? numeroRaw
        : rawGastos.length + 1;
    const fechaGasto =
      colMap.fecha !== undefined ? parseExcelDate(row[colMap.fecha]) : null;
    const pct =
      colMap.porcentaje !== undefined
        ? parsePercent(row[colMap.porcentaje])
        : null;

    rawGastos.push({
      id: `gasto-${numero}-${rawGastos.length + 1}`,
      numero,
      concepto,
      montoBs,
      fechaGasto,
    });
    rawPercents.push(pct);
  }

  const totalGastos = rawGastos.reduce((acc, g) => acc + g.montoBs, 0);
  const gastos: GastoOperativo[] = rawGastos.map((g, idx) => {
    const computedPct =
      totalGastos > 0
        ? Math.round((g.montoBs / totalGastos) * 1000) / 10
        : 0;
    return {
      ...g,
      porcentaje: rawPercents[idx] ?? computedPct,
    };
  });

  return { gastos, saldoInicial, cuentasDivisa };
}

export function parseExcelWorkbookBuffer(
  buffer: Buffer,
  fileName: string,
  uploadedBy: string,
  periodOverride?: PeriodoTrimestre
): ReporteFinanciero {
  const workbook = XLSX.read(buffer, { type: 'buffer', cellDates: true });

  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error('El archivo Excel no contiene hojas válidas.');
  }

  const pagosSheet = findSheetByKeywords(
    workbook,
    ['pago', 'aporte', 'integrante', 'alumno'],
    0
  );
  const gastosSheet =
    workbook.SheetNames.length > 1
      ? findSheetByKeywords(workbook, ['gasto', 'egreso', 'caja'], 1)
      : null;

  const {
    pagos,
    otrosIngresos,
    saldoInicial: saldoFromPagos,
    meta,
  } = parsePagosSheet(pagosSheet);
  const {
    gastos,
    saldoInicial: saldoFromGastos,
    cuentasDivisa,
  } = parseGastosSheet(gastosSheet);

  if (pagos.length === 0 && otrosIngresos.length === 0 && gastos.length === 0) {
    throw new Error(
      'No se encontraron tablas reconocibles de "Relación de Pagos" ni "Relación de Gastos". Verifica los encabezados del archivo Excel.'
    );
  }

  const saldoInicialBs = Math.round(
    ((saldoFromGastos ?? saldoFromPagos ?? 0) * 100)
  ) / 100;
  const aportesPagosBs = pagos.reduce((acc, p) => acc + p.montoBs, 0);
  const otrosIngresosBs = otrosIngresos.reduce((acc, o) => acc + o.montoBs, 0);
  const ingresosPagosBs =
    Math.round((aportesPagosBs + otrosIngresosBs) * 100) / 100;
  const totalGastosBs =
    Math.round(gastos.reduce((acc, g) => acc + g.montoBs, 0) * 100) / 100;
  const saldoRestanteBs =
    Math.round((saldoInicialBs + ingresosPagosBs - totalGastosBs) * 100) / 100;

  const solventes = pagos.filter((p) => p.estado === 'Pagado').length;
  const pendientes = pagos.length - solventes;

  const safeSlug = fileName
    .replace(/\.[^.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);

  const detected = detectTrimestreFromPeriodo(
    meta.periodo,
    periodOverride || { trimestre: 'Septiembre - Diciembre', anio: 2026 }
  );
  const finalPeriod = periodOverride || detected;
  const periodoLabel = `${finalPeriod.trimestre} ${finalPeriod.anio} | Universidad Tecnológica del Centro (UNITEC)`;

  return {
    id: `${safeSlug || 'reporte'}-${Date.now()}`,
    nombreArchivo: fileName,
    titulo: meta.titulo,
    subtitulo: meta.subtitulo,
    periodo: meta.periodo.includes(String(finalPeriod.anio))
      ? meta.periodo
      : periodoLabel,
    trimestre: finalPeriod.trimestre,
    anio: finalPeriod.anio,
    fechaCarga: new Date().toISOString(),
    cargadoPor: uploadedBy,
    fechaCierre: null,
    cerradoPor: null,
    saldoInicialBs,
    ingresosPagosBs,
    totalGastosBs,
    saldoRestanteBs,
    totalIntegrantes: pagos.length,
    solventes,
    pendientes,
    pagos,
    otrosIngresos,
    cuentasDivisa,
    gastos,
  };
}
