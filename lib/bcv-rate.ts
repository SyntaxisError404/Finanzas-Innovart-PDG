import type { PagoIntegrante } from './types';

export interface BcvRateInfo {
  rate: number;
  isLive: boolean;
  updatedAt: string | null;
}

interface HistoricalRateEntry {
  fecha: string;
  promedio: number;
}

export async function fetchLiveBcvRate(): Promise<BcvRateInfo> {
  const fallback = Number(process.env.NEXT_PUBLIC_TASA_USD) || 50;

  try {
    const res = await fetch('https://ve.dolarapi.com/v1/dolares/oficial', {
      signal: AbortSignal.timeout(2500),
      next: { revalidate: 1800 },
    });

    if (!res.ok) {
      return { rate: fallback, isLive: false, updatedAt: null };
    }

    const data = (await res.json()) as {
      promedio?: number;
      fechaActualizacion?: string;
    };

    const rate = Number(data?.promedio);
    if (!Number.isFinite(rate) || rate <= 0) {
      return { rate: fallback, isLive: false, updatedAt: null };
    }

    return {
      rate: Math.round(rate * 100) / 100,
      isLive: true,
      updatedAt: data.fechaActualizacion || null,
    };
  } catch {
    return { rate: fallback, isLive: false, updatedAt: null };
  }
}

async function fetchHistoricalSeries(
  url: string
): Promise<HistoricalRateEntry[]> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(4000),
      next: { revalidate: 3600 },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as HistoricalRateEntry[];
    if (!Array.isArray(data)) return [];
    return data.filter(
      (item) =>
        typeof item?.fecha === 'string' &&
        typeof item?.promedio === 'number' &&
        item.promedio > 0 &&
        item.fecha >= '2026-01-01'
    );
  } catch {
    return [];
  }
}

function findClosestRate(
  series: HistoricalRateEntry[],
  targetRate: number
): { entry: HistoricalRateEntry; diff: number } | null {
  if (series.length === 0) return null;
  let best: { entry: HistoricalRateEntry; diff: number } | null = null;
  for (const entry of series) {
    const diff = Math.abs(entry.promedio - targetRate);
    if (!best || diff < best.diff) {
      best = { entry, diff };
    }
  }
  return best;
}

/**
 * Infiere la fecha de pago de cada integrante buscando el día en que el monto
 * pagado en Bs. equivalía a 5 unidades ($5 USD o 5€ EUR) según el histórico BCV.
 */
export async function inferPaymentDatesFromBcv(
  pagos: PagoIntegrante[],
  montoReferenciaDivisa = 5
): Promise<PagoIntegrante[]> {
  const needsInference = pagos.some((p) => !p.fechaPago && p.montoBs > 0);
  if (!needsInference) return pagos;

  const [usdSeries, eurSeries] = await Promise.all([
    fetchHistoricalSeries(
      'https://ve.dolarapi.com/v1/historicos/dolares/oficial'
    ),
    fetchHistoricalSeries(
      'https://ve.dolarapi.com/v1/historicos/euros/oficial'
    ),
  ]);

  if (usdSeries.length === 0 && eurSeries.length === 0) {
    return pagos;
  }

  return pagos.map((pago) => {
    if (pago.fechaPago || pago.montoBs <= 0) return pago;

    const targetRate = pago.montoBs / montoReferenciaDivisa;
    const bestUsd = findClosestRate(usdSeries, targetRate);
    const bestEur = findClosestRate(eurSeries, targetRate);

    // Preferir EUR si coincide con mucha mayor precisión que USD
    if (
      bestEur &&
      (!bestUsd || (bestEur.diff < 1.5 && bestUsd.diff > bestEur.diff * 3))
    ) {
      return {
        ...pago,
        fechaPago: bestEur.entry.fecha,
        tasaReferencia: Math.round(bestEur.entry.promedio * 100) / 100,
        divisaReferencia: 'EUR',
      };
    }

    if (bestUsd) {
      return {
        ...pago,
        fechaPago: bestUsd.entry.fecha,
        tasaReferencia: Math.round(bestUsd.entry.promedio * 100) / 100,
        divisaReferencia: 'USD',
      };
    }

    return pago;
  });
}
