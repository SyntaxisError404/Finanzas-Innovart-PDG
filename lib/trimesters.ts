import type { PeriodoTrimestre, TrimestreNombre } from './types';

export const TRIMESTRES_ORDEN: TrimestreNombre[] = [
  'Enero - Abril',
  'Abril - Julio',
  'Septiembre - Diciembre',
];

export function isValidTrimestre(val: string): val is TrimestreNombre {
  return TRIMESTRES_ORDEN.includes(val as TrimestreNombre);
}

export function getNextTrimestre(
  trimestre: TrimestreNombre,
  anio: number
): PeriodoTrimestre {
  if (trimestre === 'Enero - Abril') {
    return { trimestre: 'Abril - Julio', anio };
  }
  if (trimestre === 'Abril - Julio') {
    return { trimestre: 'Septiembre - Diciembre', anio };
  }
  return { trimestre: 'Enero - Abril', anio: anio + 1 };
}

export function detectTrimestreFromPeriodo(
  periodoText: string,
  fallback: PeriodoTrimestre = {
    trimestre: 'Septiembre - Diciembre',
    anio: 2026,
  }
): PeriodoTrimestre {
  const norm = (periodoText || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  let trimestre: TrimestreNombre = fallback.trimestre;
  if (norm.includes('enero') && norm.includes('abril')) {
    trimestre = 'Enero - Abril';
  } else if (norm.includes('abril') && norm.includes('julio')) {
    trimestre = 'Abril - Julio';
  } else if (norm.includes('septiembre') || norm.includes('diciembre')) {
    trimestre = 'Septiembre - Diciembre';
  }

  const yearMatch = norm.match(/\b(20\d{2})\b/);
  const anio = yearMatch ? Number(yearMatch[1]) : fallback.anio;

  return { trimestre, anio };
}
