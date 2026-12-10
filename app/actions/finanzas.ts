'use server';

import { revalidatePath } from 'next/cache';
import { getAuthenticatedUser } from '@/lib/auth';
import { inferPaymentDatesFromBcv } from '@/lib/bcv-rate';
import { parseExcelWorkbookBuffer } from '@/lib/excel-parser';
import {
  closeCurrentTrimester,
  deleteHistoryReport,
  reactivateHistoryReport,
  saveUploadedReport,
} from '@/lib/finanzas-store';
import { isValidTrimestre } from '@/lib/trimesters';
import type { FinanzasStore, PeriodoTrimestre } from '@/lib/types';

export interface FinanzasActionResponse {
  success: boolean;
  store?: FinanzasStore;
  error?: string;
}

export async function uploadExcelReportAction(
  formData: FormData
): Promise<FinanzasActionResponse> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return {
      success: false,
      error: 'Sesión expirada. Inicia sesión nuevamente para subir archivos.',
    };
  }

  const file = formData.get('file');
  if (!(file instanceof File) || file.size === 0) {
    return {
      success: false,
      error: 'Selecciona un archivo Excel (.xlsx o .xls) válido.',
    };
  }

  const lowerName = file.name.toLowerCase();
  if (!lowerName.endsWith('.xlsx') && !lowerName.endsWith('.xls')) {
    return {
      success: false,
      error: 'Formato no admitido. Sube un archivo .xlsx o .xls.',
    };
  }

  const rawTrimestre = String(formData.get('trimestre') || '').trim();
  const rawAnio = Number(formData.get('anio'));
  const periodOverride: PeriodoTrimestre | undefined =
    isValidTrimestre(rawTrimestre) &&
    Number.isFinite(rawAnio) &&
    rawAnio >= 2020 &&
    rawAnio <= 2100
      ? { trimestre: rawTrimestre, anio: rawAnio }
      : undefined;

  try {
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const parsedReport = parseExcelWorkbookBuffer(
      buffer,
      file.name,
      user.username,
      periodOverride
    );
    const pagosConFecha = await inferPaymentDatesFromBcv(parsedReport.pagos);
    const report = {
      ...parsedReport,
      pagos: pagosConFecha,
    };
    const store = await saveUploadedReport(report);

    revalidatePath('/admin');
    return { success: true, store };
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'No se pudo procesar el archivo Excel.';
    return { success: false, error: message };
  }
}

export async function closeTrimesterAction(): Promise<FinanzasActionResponse> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return {
      success: false,
      error: 'Sesión expirada. Inicia sesión nuevamente.',
    };
  }

  const store = await closeCurrentTrimester(user.username);
  revalidatePath('/admin');
  return { success: true, store };
}

export async function deleteHistoryReportAction(
  reportId: string
): Promise<FinanzasActionResponse> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return {
      success: false,
      error: 'Sesión no autorizada.',
    };
  }

  const store = await deleteHistoryReport(reportId);
  revalidatePath('/admin');
  return { success: true, store };
}

export async function reactivateHistoryReportAction(
  reportId: string
): Promise<FinanzasActionResponse> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return {
      success: false,
      error: 'Sesión no autorizada.',
    };
  }

  const store = await reactivateHistoryReport(reportId);
  revalidatePath('/admin');
  return { success: true, store };
}
