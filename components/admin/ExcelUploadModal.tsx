'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileSpreadsheet,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import { uploadExcelReportAction } from '@/app/actions/finanzas';
import { TRIMESTRES_ORDEN } from '@/lib/trimesters';
import type {
  FinanzasStore,
  PeriodoTrimestre,
  TrimestreNombre,
} from '@/lib/types';

interface ExcelUploadModalProps {
  isOpen: boolean;
  defaultPeriod: PeriodoTrimestre;
  title?: string;
  subtitle?: string;
  onClose: () => void;
  onUploaded: (store: FinanzasStore) => void;
}

export default function ExcelUploadModal({
  isOpen,
  defaultPeriod,
  title = 'Cargar archivo Excel al servidor',
  subtitle = 'Todos los usuarios que entren verán la información actualizada',
  onClose,
  onUploaded,
}: ExcelUploadModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [trimestre, setTrimestre] = useState<TrimestreNombre>(
    defaultPeriod.trimestre
  );
  const [anio, setAnio] = useState<number>(defaultPeriod.anio);
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setTrimestre(defaultPeriod.trimestre);
      setAnio(defaultPeriod.anio);
      setErrorMsg(null);
      setSuccessMsg(null);
    }
  }, [isOpen, defaultPeriod.trimestre, defaultPeriod.anio]);

  if (!isOpen) return null;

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

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setErrorMsg('Selecciona un archivo Excel primero.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('trimestre', trimestre);
      formData.append('anio', String(anio));

      const res = await uploadExcelReportAction(formData);

      if (!res.success || !res.store) {
        setErrorMsg(res.error || 'No se pudo procesar el archivo.');
        return;
      }

      setSuccessMsg(
        `Excel cargado para ${trimestre} ${anio} y guardado para todos.`
      );
      onUploaded(res.store);
      setTimeout(() => {
        setSelectedFile(null);
        setSuccessMsg(null);
        onClose();
      }, 650);
    } catch {
      setErrorMsg('Ocurrió un error al subir el archivo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-zinc-950/55 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white rounded-[28px] border border-zinc-200 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-[#6838a8] flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-zinc-900">{title}</h3>
              <p className="text-[11px] text-zinc-400">{subtitle}</p>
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

        <form onSubmit={handleUpload} className="p-6 space-y-4">
          {/* Selectores de Trimestre y Año */}
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block text-[11px] font-semibold text-zinc-600 mb-1">
                Trimestre académico
              </label>
              <select
                value={trimestre}
                onChange={(e) =>
                  setTrimestre(e.target.value as TrimestreNombre)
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
                value={anio}
                onChange={(e) => setAnio(Number(e.target.value))}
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
                  Arrastra tu archivo Excel aquí o haz clic para seleccionarlo
                </p>
                <p className="text-xs text-zinc-400 mt-1">
                  Formatos aceptados:{' '}
                  <span className="font-medium">.xlsx</span>,{' '}
                  <span className="font-medium">.xls</span>
                </p>
              </div>
            )}
          </div>

          <div className="rounded-2xl bg-[#faf8fd] border border-zinc-200/70 p-3 text-[11px] text-zinc-600 space-y-1">
            <p className="font-semibold text-zinc-800">
              Hojas reconocidas automáticamente:
            </p>
            <p>
              • <strong>Relación de Pagos:</strong> C.I., Nombre, Apellido,
              Correo, Monto (Bs.), Estado y Fecha (si no trae fecha, se calcula
              con la tasa BCV).
            </p>
            <p>
              • <strong>Relación de Gastos:</strong> Saldo inicial, Concepto,
              Monto (Bs.) y % del Total.
            </p>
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

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-full border border-zinc-200 text-xs font-medium text-zinc-600 hover:bg-zinc-50 transition cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !selectedFile}
              className="h-10 px-5 rounded-full bg-[#6838a8] hover:bg-[#572c91] text-white text-xs font-semibold inline-flex items-center gap-2 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Procesando...</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  <span>Guardar y Publicar</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
