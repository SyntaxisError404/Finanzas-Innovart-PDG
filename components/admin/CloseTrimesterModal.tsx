'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Archive,
  ArrowRight,
  CheckCircle2,
  FolderCheck,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import {
  closeTrimesterAction,
  uploadExcelReportAction,
} from '@/app/actions/finanzas';
import { getNextTrimestre, TRIMESTRES_ORDEN } from '@/lib/trimesters';
import type {
  FinanzasStore,
  ReporteFinanciero,
  TrimestreNombre,
} from '@/lib/types';
import { formatBs, formatUsd } from './formatters';

interface CloseTrimesterModalProps {
  isOpen: boolean;
  currentReport: ReporteFinanciero | null;
  tasaUsd: number;
  onClose: () => void;
  onStoreUpdated: (store: FinanzasStore) => void;
}

export default function CloseTrimesterModal({
  isOpen,
  currentReport,
  tasaUsd,
  onClose,
  onStoreUpdated,
}: CloseTrimesterModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [step, setStep] = useState<'confirm' | 'upload'>('confirm');
  const [closedLabel, setClosedLabel] = useState('');

  // Próximo trimestre
  const [nextTrimestre, setNextTrimestre] =
    useState<TrimestreNombre>('Enero - Abril');
  const [nextAnio, setNextAnio] = useState<number>(2027);

  // Archivo Excel del siguiente trimestre
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen && currentReport) {
      setStep('confirm');
      setSelectedFile(null);
      setErrorMsg(null);
      setSuccessMsg(null);
      const next = getNextTrimestre(currentReport.trimestre, currentReport.anio);
      setNextTrimestre(next.trimestre);
      setNextAnio(next.anio);
      setClosedLabel(`${currentReport.trimestre} ${currentReport.anio}`);
    }
  }, [isOpen, currentReport]);

  if (!isOpen) return null;

  const handleConfirmClose = async () => {
    if (!currentReport) return;
    setIsPending(true);
    setErrorMsg(null);

    try {
      const res = await closeTrimesterAction();
      if (!res.success || !res.store) {
        setErrorMsg(res.error || 'No se pudo cerrar el trimestre.');
        return;
      }

      onStoreUpdated(res.store);
      setNextTrimestre(res.store.nextPeriod.trimestre);
      setNextAnio(res.store.nextPeriod.anio);
      setStep('upload');
    } catch {
      setErrorMsg('Error al archivar el trimestre.');
    } finally {
      setIsPending(false);
    }
  };

  const handleFileChange = (file: File | null) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    if (!file) return;
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.xlsx') && !lower.endsWith('.xls')) {
      setErrorMsg('Solo se admiten archivos Excel (.xlsx o .xls).');
      return;
    }
    setSelectedFile(file);
  };

  const handleUploadNext = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setErrorMsg('Selecciona el archivo Excel del nuevo trimestre.');
      return;
    }

    setIsPending(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('trimestre', nextTrimestre);
      formData.append('anio', String(nextAnio));

      const res = await uploadExcelReportAction(formData);
      if (!res.success || !res.store) {
        setErrorMsg(res.error || 'No se pudo procesar el archivo Excel.');
        return;
      }

      setSuccessMsg(`¡Nuevo trimestre ${nextTrimestre} ${nextAnio} cargado!`);
      onStoreUpdated(res.store);
      setTimeout(() => {
        onClose();
      }, 700);
    } catch {
      setErrorMsg('Ocurrió un error al subir el archivo.');
    } finally {
      setIsPending(false);
    }
  };

  const predictedNext = currentReport
    ? getNextTrimestre(currentReport.trimestre, currentReport.anio)
    : { trimestre: nextTrimestre, anio: nextAnio };

  return (
    <div className="fixed inset-0 z-50 bg-zinc-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white rounded-[28px] border border-zinc-200 shadow-2xl overflow-hidden">
        {/* Cabecera */}
        <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-[#6838a8] flex items-center justify-center">
              {step === 'confirm' ? (
                <Archive className="w-5 h-5" />
              ) : (
                <FolderCheck className="w-5 h-5" />
              )}
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-900">
                {step === 'confirm'
                  ? 'Terminar Trimestre Actual'
                  : `Subir Excel: ${nextTrimestre} ${nextAnio}`}
              </h3>
              <p className="text-[11px] text-zinc-400">
                {step === 'confirm'
                  ? 'Se archivará en Historial organizado por año'
                  : 'Paso 2: Carga el archivo del próximo trimestre'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full hover:bg-zinc-100 text-zinc-500 flex items-center justify-center transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* PASO 1: CONFIRMACIÓN */}
        {step === 'confirm' && currentReport && (
          <div className="p-6 space-y-4">
            <div className="rounded-2xl bg-[#faf8fd] border border-purple-200/70 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-purple-700">
                  Trimestre a archivar
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#6838a8] text-white text-[11px] font-semibold">
                  Carpeta {currentReport.anio}
                </span>
              </div>
              <p className="text-base font-bold text-zinc-900">
                {currentReport.trimestre} {currentReport.anio}
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1 text-xs">
                <div className="bg-white rounded-xl p-2.5 border border-zinc-100">
                  <span className="text-[10px] text-zinc-400 block">
                    Ingresos
                  </span>
                  <span className="font-bold text-zinc-900 tabular-nums">
                    {formatBs(currentReport.ingresosPagosBs)}
                  </span>
                </div>
                <div className="bg-white rounded-xl p-2.5 border border-zinc-100">
                  <span className="text-[10px] text-zinc-400 block">
                    Gastos
                  </span>
                  <span className="font-bold text-amber-700 tabular-nums">
                    {formatBs(currentReport.totalGastosBs)}
                  </span>
                </div>
                <div className="col-span-2 sm:col-span-1 bg-white rounded-xl p-2.5 border border-zinc-100">
                  <span className="text-[10px] text-zinc-400 block">
                    Saldo Neto
                  </span>
                  <span className="font-bold text-emerald-700 tabular-nums">
                    {formatBs(currentReport.saldoRestanteBs)}
                  </span>
                  <span className="block text-[10px] text-zinc-400 tabular-nums">
                    {formatUsd(currentReport.saldoRestanteBs, tasaUsd)}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl bg-zinc-50 border border-zinc-200/70 p-3.5 text-xs text-zinc-600 flex items-start gap-2.5">
              <ArrowRight className="w-4 h-4 text-[#6838a8] shrink-0 mt-0.5" />
              <p>
                Al confirmar, este dashboard quedará guardado en{' '}
                <strong>Historial → {currentReport.anio}</strong> y se te pedirá
                cargar el Excel del siguiente trimestre:{' '}
                <strong className="text-zinc-900">
                  {predictedNext.trimestre} {predictedNext.anio}
                </strong>
                .
              </p>
            </div>

            {errorMsg && (
              <div className="flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="h-10 px-4 rounded-full border border-zinc-200 text-xs font-medium text-zinc-600 hover:bg-zinc-50 transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleConfirmClose}
                className="h-10 px-5 rounded-full bg-[#6838a8] hover:bg-[#572c91] text-white text-xs font-semibold inline-flex items-center gap-2 transition cursor-pointer disabled:opacity-60"
              >
                {isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Archivando...</span>
                  </>
                ) : (
                  <>
                    <Archive className="w-4 h-4" />
                    <span>Terminar y archivar</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* PASO 2: SUBIR PRÓXIMO EXCEL */}
        {step === 'upload' && (
          <form onSubmit={handleUploadNext} className="p-6 space-y-4">
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>
                <strong>{closedLabel}</strong> guardado en Historial. Ahora
                sube el Excel del siguiente trimestre.
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                  Siguiente trimestre
                </label>
                <select
                  value={nextTrimestre}
                  onChange={(e) =>
                    setNextTrimestre(e.target.value as TrimestreNombre)
                  }
                  className="w-full h-9 px-3 rounded-xl bg-[#faf8fd] border border-zinc-200 text-xs font-medium text-zinc-800 focus:outline-none focus:border-purple-500"
                >
                  {TRIMESTRES_ORDEN.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                  Año
                </label>
                <select
                  value={nextAnio}
                  onChange={(e) => setNextAnio(Number(e.target.value))}
                  className="w-full h-9 px-3 rounded-xl bg-[#faf8fd] border border-zinc-200 text-xs font-semibold text-zinc-800 focus:outline-none focus:border-purple-500 tabular-nums cursor-pointer"
                >
                  {[2025, 2026, 2027, 2028, 2029, 2030].map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer.files?.[0] || null;
                handleFileChange(file);
              }}
              onClick={() => inputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-6 text-center transition cursor-pointer ${
                isDragging
                  ? 'border-purple-500 bg-purple-50/70'
                  : 'border-zinc-200 hover:border-purple-400 hover:bg-[#faf8fd]'
              }`}
            >
              <input
                ref={inputRef}
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={(e) => handleFileChange(e.target.files?.[0] || null)}
              />

              <div className="w-11 h-11 rounded-2xl bg-purple-100/80 text-[#6838a8] flex items-center justify-center mx-auto mb-2.5">
                <Upload className="w-5 h-5" />
              </div>

              {selectedFile ? (
                <div>
                  <p className="text-sm font-semibold text-zinc-900">
                    {selectedFile.name}
                  </p>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    {(selectedFile.size / 1024).toFixed(1)} KB • Haz clic para
                    cambiar
                  </p>
                </div>
              ) : (
                <div>
                  <p className="text-sm font-semibold text-zinc-800">
                    Sube el Excel de {nextTrimestre} {nextAnio}
                  </p>
                  <p className="text-xs text-zinc-400 mt-1">
                    Arrastra el archivo aquí o haz clic (.xlsx, .xls)
                  </p>
                </div>
              )}
            </div>

            {errorMsg && (
              <div className="flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {successMsg && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="h-10 px-4 rounded-full border border-zinc-200 text-xs font-medium text-zinc-600 hover:bg-zinc-50 transition cursor-pointer"
              >
                Subir más tarde
              </button>
              <button
                type="submit"
                disabled={isPending || !selectedFile}
                className="h-10 px-5 rounded-full bg-[#6838a8] hover:bg-[#572c91] text-white text-xs font-semibold inline-flex items-center gap-2 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Cargando...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    <span>Cargar siguiente trimestre</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
