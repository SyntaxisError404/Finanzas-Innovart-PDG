import fs from 'fs/promises';
import path from 'path';
import { get, put } from '@vercel/blob';
import type { FinanzasStore, ReporteFinanciero } from './types';
import {
  detectTrimestreFromPeriodo,
  getNextTrimestre,
  TRIMESTRES_ORDEN,
} from './trimesters';

const DATA_DIR = path.join(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'finanzas.json');
const BLOB_PATH = 'innovart/finanzas.json';

function isBlobConfigured(): boolean {
  const hasReadWrite = Boolean((process.env.BLOB_READ_WRITE_TOKEN || '').trim());
  const hasOidcStore = Boolean(
    (process.env.BLOB_STORE_ID || '').trim() &&
      (process.env.VERCEL || process.env.VERCEL_OIDC_TOKEN)
  );
  return hasReadWrite || hasOidcStore;
}

export const DEFAULT_INNOVART_REPORT: ReporteFinanciero = {
  id: 'innovart-sep-dic-2026',
  nombreArchivo: 'Relacion_Pagos_Gastos_INNOVART_2026.xlsx',
  titulo: 'PROYECTO INNOVART — GESTIÓN FINANCIERA',
  subtitulo:
    'Relación de aportes de integrantes, gastos operativos y control de caja',
  periodo:
    'Septiembre – Diciembre 2026 | Universidad Tecnológica del Centro (UNITEC)',
  trimestre: 'Septiembre - Diciembre',
  anio: 2026,
  fechaCarga: '2026-12-06T23:00:00.000Z',
  cargadoPor: 'Sistema (Excel Base)',
  fechaCierre: null,
  cerradoPor: null,
  saldoInicialBs: 21233.84,
  ingresosPagosBs: 84328.73,
  totalGastosBs: 92087.72,
  saldoRestanteBs: 13474.85,
  totalIntegrantes: 14,
  solventes: 14,
  pendientes: 0,
  pagos: [
    {
      id: 'pago-1',
      numero: 1,
      cedula: '32,018,506',
      nombre: 'Anthony',
      apellido: 'Osuna',
      correo: 'toni.osuna27@gmail.com',
      montoBs: 4440.0,
      estado: 'Pagado',
      fechaPago: '2026-10-28',
      tasaReferencia: 888.12,
      divisaReferencia: 'USD',
      calificacion: null,
    },
    {
      id: 'pago-2',
      numero: 2,
      cedula: '33,084,863',
      nombre: 'Cristhian',
      apellido: 'Vllasana',
      correo: 'cristhianvillasana0708@gmail.com',
      montoBs: 4440.59,
      estado: 'Pagado',
      fechaPago: '2026-10-28',
      tasaReferencia: 888.12,
      divisaReferencia: 'USD',
      calificacion: null,
    },
    {
      id: 'pago-3',
      numero: 3,
      cedula: '31,753,009',
      nombre: 'Cristian',
      apellido: 'Espinoza',
      correo: 'espinoza1212cristian@gmail.com',
      montoBs: 4396.0,
      estado: 'Pagado',
      fechaPago: '2026-10-15',
      tasaReferencia: 879.12,
      divisaReferencia: 'USD',
      calificacion: null,
    },
    {
      id: 'pago-4',
      numero: 4,
      cedula: '31,456,752',
      nombre: 'Diego',
      apellido: 'Melo',
      correo: 'diegoalb.m.p@gmail.com',
      montoBs: 4416.98,
      estado: 'Pagado',
      fechaPago: '2026-10-21',
      tasaReferencia: 883.4,
      divisaReferencia: 'USD',
      calificacion: null,
    },
    {
      id: 'pago-5',
      numero: 5,
      cedula: '32,583,858',
      nombre: 'Diego',
      apellido: 'Romero',
      correo: 'enriquesulbarandiego@gmail.com',
      montoBs: 4989.61,
      estado: 'Pagado',
      fechaPago: '2026-11-03',
      tasaReferencia: 997.92,
      divisaReferencia: 'EUR',
      calificacion: null,
    },
    {
      id: 'pago-6',
      numero: 6,
      cedula: '33,004,506',
      nombre: 'Enyerling',
      apellido: 'Lozada',
      correo: 'enyerlinglozada26@gmail.com',
      montoBs: 4423.75,
      estado: 'Pagado',
      fechaPago: '2026-10-22',
      tasaReferencia: 884.75,
      divisaReferencia: 'USD',
      calificacion: null,
    },
    {
      id: 'pago-7',
      numero: 7,
      cedula: '32,276,125',
      nombre: 'Fernanda',
      apellido: 'Bonive',
      correo: 'fernandabonive@gmail.com',
      montoBs: 5005.93,
      estado: 'Pagado',
      fechaPago: '2026-11-09',
      tasaReferencia: 1001.19,
      divisaReferencia: 'EUR',
      calificacion: null,
    },
    {
      id: 'pago-8',
      numero: 8,
      cedula: '31,395,251',
      nombre: 'Flavio',
      apellido: 'Speziale',
      correo: 'flaviospeziale0503@gmail.com',
      montoBs: 4396.0,
      estado: 'Pagado',
      fechaPago: '2026-10-15',
      tasaReferencia: 879.12,
      divisaReferencia: 'USD',
      calificacion: null,
    },
    {
      id: 'pago-9',
      numero: 9,
      cedula: '32,487,801',
      nombre: 'Franklin',
      apellido: 'Perez',
      correo: 'fperezcallama56@gmail.com',
      montoBs: 4373.66,
      estado: 'Pagado',
      fechaPago: '2026-10-08',
      tasaReferencia: 874.73,
      divisaReferencia: 'USD',
      calificacion: null,
    },
    {
      id: 'pago-10',
      numero: 10,
      cedula: '32,111,229',
      nombre: 'Gabriela',
      apellido: 'Avendaño',
      correo: 'gabrielaauniversity@gmail.com',
      montoBs: 4450.0,
      estado: 'Pagado',
      fechaPago: '2026-11-02',
      tasaReferencia: 889.58,
      divisaReferencia: 'USD',
      calificacion: null,
    },
    {
      id: 'pago-11',
      numero: 11,
      cedula: '32,027,227',
      nombre: 'Leonardo',
      apellido: 'Ramos',
      correo: 'leonardoramos1027@gmail.com',
      montoBs: 4440.59,
      estado: 'Pagado',
      fechaPago: '2026-10-28',
      tasaReferencia: 888.12,
      divisaReferencia: 'USD',
      calificacion: null,
    },
    {
      id: 'pago-12',
      numero: 12,
      cedula: '27,347,451',
      nombre: 'Maikel',
      apellido: 'Barrientos',
      correo: 'barrientosmaikel10@gmail.com',
      montoBs: 4440.59,
      estado: 'Pagado',
      fechaPago: '2026-10-28',
      tasaReferencia: 888.12,
      divisaReferencia: 'USD',
      calificacion: null,
    },
    {
      id: 'pago-13',
      numero: 13,
      cedula: '32,614,746',
      nombre: 'Oliannys',
      apellido: 'Acosta',
      correo: '',
      montoBs: 5058.66,
      estado: 'Pagado',
      fechaPago: '2026-11-26',
      tasaReferencia: 1011.73,
      divisaReferencia: 'EUR',
      calificacion: null,
    },
    {
      id: 'pago-14',
      numero: 14,
      cedula: '31,504,995',
      nombre: 'Valeria',
      apellido: 'Vanegas',
      correo: '',
      montoBs: 5042.24,
      estado: 'Pagado',
      fechaPago: '2026-11-17',
      tasaReferencia: 1008.31,
      divisaReferencia: 'EUR',
      calificacion: null,
    },
  ],
  otrosIngresos: [
    {
      id: 'otro-ingreso-15',
      numero: 15,
      descripcion: 'ingreso diferencia por usdt',
      montoBs: 4430.0,
    },
    {
      id: 'otro-ingreso-16',
      numero: 16,
      descripcion: 'ingreso intereses bancarios',
      montoBs: 1101.89,
    },
    {
      id: 'otro-ingreso-17',
      numero: 17,
      descripcion: 'ingreso usdt vendido',
      montoBs: 9960.0,
    },
    {
      id: 'otro-ingreso-18',
      numero: 18,
      descripcion: 'Ingreso adicional #4',
      montoBs: 4522.24,
    },
  ],
  cuentasDivisa: [
    {
      titulo: 'CUADRE DE CUENTA USDT (INGRESOS VS. EGRESOS)',
      montoInicialUsd: 34.7,
      gastosUsd: 25.15,
      saldoNetoUsd: 9.55,
    },
    {
      titulo: 'CUADRE DE CAJA EN DIVISA (INGRESOS VS. EGRESOS)',
      montoInicialUsd: 8.0,
      gastosUsd: 0,
      saldoNetoUsd: 8.0,
    },
    {
      titulo: 'IMPLEMENTOS DISPONIBLES PARA VENDER',
      montoInicialUsd: 5.17,
      gastosUsd: 0,
      saldoNetoUsd: 5.17,
    },
  ],
  gastos: [
    {
      id: 'gasto-1',
      numero: 1,
      concepto: 'Pago Cuenta Canvas',
      montoBs: 978.0,
      porcentaje: 1.1,
      fechaGasto: null,
    },
    {
      id: 'gasto-2',
      numero: 2,
      concepto: 'Intrumentos de Proyecto',
      montoBs: 13333.35,
      porcentaje: 14.5,
      fechaGasto: null,
    },
    {
      id: 'gasto-3',
      numero: 3,
      concepto: 'Gastos Delivery',
      montoBs: 5644.45,
      porcentaje: 6.1,
      fechaGasto: null,
    },
    {
      id: 'gasto-4',
      numero: 4,
      concepto: 'Gastos Papeleria',
      montoBs: 5000.0,
      porcentaje: 5.4,
      fechaGasto: null,
    },
    {
      id: 'gasto-5',
      numero: 5,
      concepto: 'Gastos Refrescos',
      montoBs: 1000.0,
      porcentaje: 1.1,
      fechaGasto: null,
    },
    {
      id: 'gasto-6',
      numero: 6,
      concepto: 'Gastos Chucherias',
      montoBs: 4200.0,
      porcentaje: 4.6,
      fechaGasto: null,
    },
    {
      id: 'gasto-7',
      numero: 7,
      concepto: 'conversion a usdt (34,7)',
      montoBs: 35500.0,
      porcentaje: 38.6,
      fechaGasto: null,
    },
    {
      id: 'gasto-8',
      numero: 8,
      concepto: 'Compra de Sensor Biometrico',
      montoBs: 23524.09,
      porcentaje: 25.5,
      fechaGasto: null,
    },
    {
      id: 'gasto-9',
      numero: 9,
      concepto: 'Pago Canvas',
      montoBs: 1510.56,
      porcentaje: 1.6,
      fechaGasto: null,
    },
    {
      id: 'gasto-10',
      numero: 10,
      concepto: 'Comisiones Bancarias',
      montoBs: 1397.27,
      porcentaje: 1.5,
      fechaGasto: null,
    },
  ],
};

function getInitialStore(): FinanzasStore {
  return {
    currentReport: DEFAULT_INNOVART_REPORT,
    nextPeriod: getNextTrimestre(
      DEFAULT_INNOVART_REPORT.trimestre,
      DEFAULT_INNOVART_REPORT.anio
    ),
    history: [],
  };
}

function normalizeLegacyReport(raw: ReporteFinanciero): ReporteFinanciero {
  const detected = detectTrimestreFromPeriodo(raw.periodo || '');
  return {
    ...raw,
    trimestre: raw.trimestre || detected.trimestre,
    anio: Number.isFinite(raw.anio) ? raw.anio : detected.anio,
  };
}

function parseStorePayload(rawText: string): FinanzasStore | null {
  try {
    const parsed = JSON.parse(rawText) as Partial<FinanzasStore> & {
      activeReportId?: string;
      reports?: ReporteFinanciero[];
    };

    if (parsed && 'nextPeriod' in parsed && Array.isArray(parsed.history)) {
      const currentReport = parsed.currentReport
        ? normalizeLegacyReport(parsed.currentReport)
        : null;
      const history = parsed.history.map(normalizeLegacyReport);
      const nextPeriod =
        parsed.nextPeriod ||
        (currentReport
          ? getNextTrimestre(currentReport.trimestre, currentReport.anio)
          : { trimestre: 'Enero - Abril', anio: 2027 });

      return { currentReport, nextPeriod, history };
    }

    if (parsed && Array.isArray(parsed.reports) && parsed.reports.length > 0) {
      const active =
        parsed.reports.find((r) => r.id === parsed.activeReportId) ||
        parsed.reports[0];
      const normalized = normalizeLegacyReport(active);
      return {
        currentReport: normalized,
        nextPeriod: getNextTrimestre(normalized.trimestre, normalized.anio),
        history: [],
      };
    }
  } catch {
    return null;
  }
  return null;
}

async function readLocalStoreFile(): Promise<FinanzasStore> {
  try {
    const rawText = await fs.readFile(DATA_FILE, 'utf8');
    const parsed = parseStorePayload(rawText);
    if (parsed) return parsed;
  } catch {
    // Archivo no existe o corrupto -> inicializar
  }

  const initial = getInitialStore();
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(initial, null, 2), 'utf8');
  } catch {
    // Ignorar en entornos serverless de solo lectura
  }
  return initial;
}

async function writeToBlob(store: FinanzasStore): Promise<void> {
  const body = JSON.stringify(store, null, 2);
  try {
    await put(BLOB_PATH, body, {
      access: 'private',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
      cacheControlMaxAge: 60,
    });
  } catch {
    await put(BLOB_PATH, body, {
      access: 'public',
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: 'application/json',
      cacheControlMaxAge: 60,
    });
  }
}

async function readFromBlob(): Promise<FinanzasStore> {
  try {
    let result = null;
    try {
      result = await get(BLOB_PATH, { access: 'private', useCache: false });
    } catch {
      result = await get(BLOB_PATH, { access: 'public', useCache: false });
    }

    if (result?.stream) {
      const text = await new Response(result.stream).text();
      const parsed = parseStorePayload(text);
      if (parsed) return parsed;
    }
  } catch {
    // Si aún no existe o hubo error transitorio de lectura, inicializar abajo
  }

  const seed = await readLocalStoreFile();
  try {
    await writeToBlob(seed);
  } catch {
    // Mantener el seed en respuesta si la escritura falla
  }
  return seed;
}

async function ensureStoreFile(): Promise<FinanzasStore> {
  if (isBlobConfigured()) {
    return readFromBlob();
  }
  return readLocalStoreFile();
}

export async function readFinanzasStore(): Promise<FinanzasStore> {
  return ensureStoreFile();
}

export async function writeFinanzasStore(store: FinanzasStore): Promise<void> {
  if (isBlobConfigured()) {
    await writeToBlob(store);
    return;
  }
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DATA_FILE, JSON.stringify(store, null, 2), 'utf8');
}

function findPreviousTrimesterReport(
  candidates: ReporteFinanciero[],
  target: ReporteFinanciero
): ReporteFinanciero | null {
  const targetIdx = TRIMESTRES_ORDEN.indexOf(target.trimestre);
  const earlier = candidates.filter((c) => {
    if (c.anio < target.anio) return true;
    if (c.anio === target.anio) {
      return TRIMESTRES_ORDEN.indexOf(c.trimestre) < targetIdx;
    }
    return false;
  });
  if (earlier.length === 0) return null;
  earlier.sort((a, b) => {
    if (a.anio !== b.anio) return b.anio - a.anio;
    return (
      TRIMESTRES_ORDEN.indexOf(b.trimestre) -
      TRIMESTRES_ORDEN.indexOf(a.trimestre)
    );
  });
  return earlier[0];
}

export async function saveUploadedReport(
  report: ReporteFinanciero
): Promise<FinanzasStore> {
  const store = await ensureStoreFile();

  // Quitar del historial si se está reemplazando el mismo trimestre+año
  let nextHistory = store.history.filter(
    (item) =>
      !(item.trimestre === report.trimestre && item.anio === report.anio)
  );

  // Si había otro trimestre activo diferente, conservarlo en el historial
  if (
    store.currentReport &&
    !(
      store.currentReport.trimestre === report.trimestre &&
      store.currentReport.anio === report.anio
    )
  ) {
    const archivedPrev: ReporteFinanciero = {
      ...store.currentReport,
      fechaCierre: store.currentReport.fechaCierre || new Date().toISOString(),
    };
    nextHistory = [
      archivedPrev,
      ...nextHistory.filter(
        (item) =>
          !(
            item.trimestre === archivedPrev.trimestre &&
            item.anio === archivedPrev.anio
          )
      ),
    ];
  }

  // Si el Excel del nuevo trimestre no trae saldo inicial (>0), heredar el saldo restante del trimestre anterior
  let finalReport = report;
  if (finalReport.saldoInicialBs <= 0) {
    const prevReport = findPreviousTrimesterReport(nextHistory, finalReport);
    if (prevReport) {
      const inheritedSaldoInicial = prevReport.saldoRestanteBs;
      const recalculatedSaldoRestante =
        Math.round(
          (inheritedSaldoInicial +
            finalReport.ingresosPagosBs -
            finalReport.totalGastosBs) *
            100
        ) / 100;
      finalReport = {
        ...finalReport,
        saldoInicialBs: inheritedSaldoInicial,
        saldoRestanteBs: recalculatedSaldoRestante,
      };
    }
  }

  const nextStore: FinanzasStore = {
    currentReport: finalReport,
    nextPeriod: getNextTrimestre(finalReport.trimestre, finalReport.anio),
    history: nextHistory,
  };
  await writeFinanzasStore(nextStore);
  return nextStore;
}

export async function closeCurrentTrimester(
  closedBy: string
): Promise<FinanzasStore> {
  const store = await ensureStoreFile();
  if (!store.currentReport) {
    return store;
  }

  const closedReport: ReporteFinanciero = {
    ...store.currentReport,
    fechaCierre: new Date().toISOString(),
    cerradoPor: closedBy,
  };

  // Si ya existía el mismo trimestre+año en historial, reemplazarlo limpiamente
  const remainingHistory = store.history.filter(
    (item) =>
      !(
        item.trimestre === closedReport.trimestre &&
        item.anio === closedReport.anio
      )
  );

  const nextStore: FinanzasStore = {
    currentReport: null,
    nextPeriod: getNextTrimestre(closedReport.trimestre, closedReport.anio),
    history: [closedReport, ...remainingHistory],
  };

  await writeFinanzasStore(nextStore);
  return nextStore;
}

export async function deleteHistoryReport(
  reportId: string
): Promise<FinanzasStore> {
  const store = await ensureStoreFile();
  const nextStore: FinanzasStore = {
    ...store,
    history: store.history.filter((r) => r.id !== reportId),
  };
  await writeFinanzasStore(nextStore);
  return nextStore;
}

export async function reactivateHistoryReport(
  reportId: string
): Promise<FinanzasStore> {
  const store = await ensureStoreFile();
  const target = store.history.find((r) => r.id === reportId);
  if (!target) return store;

  let nextHistory = store.history.filter((r) => r.id !== reportId);

  // Si había un trimestre activo, archivarlo primero para no perder sus datos
  if (store.currentReport) {
    const archivedCurrent: ReporteFinanciero = {
      ...store.currentReport,
      fechaCierre: store.currentReport.fechaCierre || new Date().toISOString(),
    };
    nextHistory = [
      archivedCurrent,
      ...nextHistory.filter(
        (h) =>
          !(
            h.trimestre === archivedCurrent.trimestre &&
            h.anio === archivedCurrent.anio
          )
      ),
    ];
  }

  const reactivated: ReporteFinanciero = {
    ...target,
    fechaCierre: null,
    cerradoPor: null,
  };

  const nextStore: FinanzasStore = {
    currentReport: reactivated,
    nextPeriod: getNextTrimestre(reactivated.trimestre, reactivated.anio),
    history: nextHistory,
  };

  await writeFinanzasStore(nextStore);
  return nextStore;
}
