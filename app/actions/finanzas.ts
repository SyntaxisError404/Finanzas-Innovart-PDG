'use server';

import { revalidatePath } from 'next/cache';
import { getAuthenticatedUser } from '@/lib/auth';
import { inferPaymentDatesFromBcv } from '@/lib/bcv-rate';
import { parseExcelWorkbookBuffer } from '@/lib/excel-parser';
import { saveUploadedReport } from '@/lib/finanzas-store';
import { FinanzasStore } from '@/lib/types';

export interface UploadExcelResponse {
  success: boolean;
  store?: FinanzasStore;
  error?: string;
}

export async function uploadExcelReportAction(
  formData: FormData
): Promise<UploadExcelResponse> {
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

  try {
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const parsedReport = parseExcelWorkbookBuffer(
      buffer,
      file.name,
      user.username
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
