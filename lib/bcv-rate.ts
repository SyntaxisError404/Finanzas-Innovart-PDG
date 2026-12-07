export interface BcvRateInfo {
  rate: number;
  isLive: boolean;
  updatedAt: string | null;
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
