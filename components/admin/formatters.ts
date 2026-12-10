import { ReporteFinanciero } from '@/lib/types';

export function formatBs(amount: number): string {
  return `${Number(amount || 0).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} Bs.`;
}

export function formatUsd(amountBs: number, tasaUsd: number): string {
  const safeRate = tasaUsd > 0 ? tasaUsd : 1;
  const usd = Number(amountBs || 0) / safeRate;
  return `$${usd.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function getInitials(name: string): string {
  const parts = (name || 'IN')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'IN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatFechaDisplay(value: string | null): string {
  if (!value) return '—';
  if (/^\d{4}-\d{2}-\d{2}/.test(value)) {
    const [y, m, d] = value.slice(0, 10).split('-');
    return `${d}/${m}/${y}`;
  }
  return value;
}

export function buildFinanzasCsv(
  report: ReporteFinanciero,
  tasaUsd: number
): string {
  const lines: string[] = [];
  const escapeCell = (val: unknown) =>
    `"${String(val ?? '').replace(/"/g, '""')}"`;

  lines.push(escapeCell(report.titulo));
  lines.push(escapeCell(`Período: ${report.periodo}`));
  lines.push('');

  lines.push(
    [
      'Tipo',
      '#',
      'C.I. / Concepto',
      'Integrante',
      'Correo',
      'Fecha',
      'Monto_Bs',
      'Equiv_USD',
      'Estado / %',
    ]
      .map(escapeCell)
      .join(',')
  );

  for (const p of report.pagos) {
    const equivUsd =
      tasaUsd > 0 ? (p.montoBs / tasaUsd).toFixed(2) : '0.00';
    lines.push(
      [
        'Pago Integrante',
        p.numero,
        p.cedula,
        `${p.nombre} ${p.apellido}`.trim(),
        p.correo || 'Sin correo',
        p.fechaPago || report.periodo,
        p.montoBs.toFixed(2),
        equivUsd,
        p.estado,
      ]
        .map(escapeCell)
        .join(',')
    );
  }

  for (const o of report.otrosIngresos || []) {
    const equivUsd =
      tasaUsd > 0 ? (o.montoBs / tasaUsd).toFixed(2) : '0.00';
    lines.push(
      [
        'Otro Ingreso',
        o.numero,
        o.descripcion,
        '',
        '',
        report.periodo,
        o.montoBs.toFixed(2),
        equivUsd,
        'Recibido',
      ]
        .map(escapeCell)
        .join(',')
    );
  }

  for (const g of report.gastos) {
    const equivUsd =
      tasaUsd > 0 ? (g.montoBs / tasaUsd).toFixed(2) : '0.00';
    lines.push(
      [
        'Gasto Operativo',
        g.numero,
        g.concepto,
        '',
        '',
        g.fechaGasto || report.periodo,
        g.montoBs.toFixed(2),
        equivUsd,
        `${g.porcentaje.toFixed(1)}%`,
      ]
        .map(escapeCell)
        .join(',')
    );
  }

  lines.push('');
  lines.push(
    ['Resumen', 'Saldo Inicial', '', '', '', '', report.saldoInicialBs.toFixed(2)]
      .map(escapeCell)
      .join(',')
  );
  lines.push(
    ['Resumen', 'Ingresos por Pagos', '', '', '', '', report.ingresosPagosBs.toFixed(2)]
      .map(escapeCell)
      .join(',')
  );
  lines.push(
    ['Resumen', 'Total Gastos Ejecutados', '', '', '', '', report.totalGastosBs.toFixed(2)]
      .map(escapeCell)
      .join(',')
  );
  lines.push(
    ['Resumen', 'Saldo Restante Disponible', '', '', '', '', report.saldoRestanteBs.toFixed(2)]
      .map(escapeCell)
      .join(',')
  );

  return '\uFEFF' + lines.join('\n');
}
