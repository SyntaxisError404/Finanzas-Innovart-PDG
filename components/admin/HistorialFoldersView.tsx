'use client';

import React, { useMemo, useState, useTransition } from 'react';
import {
  CalendarRange,
  CheckCircle2,
  Eye,
  Flag,
  Folder,
  FolderOpen,
  RotateCcw,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import {
  deleteHistoryReportAction,
  reactivateHistoryReportAction,
} from '@/app/actions/finanzas';
import { TRIMESTRES_ORDEN } from '@/lib/trimesters';
import type {
  FinanzasStore,
  PeriodoTrimestre,
  ReporteFinanciero,
  TrimestreNombre,
} from '@/lib/types';
import { formatBs, formatUsd } from './formatters';

interface HistorialFoldersViewProps {
  store: FinanzasStore;
  viewingReportId: string | null;
  tasaUsd: number;
  onInspectReport: (reportId: string, isCurrent: boolean) => void;
  onOpenCloseModal: () => void;
  onOpenUploadForPeriod: (period: PeriodoTrimestre) => void;
  onStoreUpdated: (store: FinanzasStore) => void;
}

const TRIMESTRE_SHORT_LABELS: Record<TrimestreNombre, string> = {
  'Enero - Abril': 'Ene–Abr',
  'Abril - Julio': 'Abr–Jul',
  'Septiembre - Diciembre': 'Sep–Dic',
};

export default function HistorialFoldersView({
  store,
  viewingReportId,
  tasaUsd,
  onInspectReport,
  onOpenCloseModal,
  onOpenUploadForPeriod,
  onStoreUpdated,
}: HistorialFoldersViewProps) {
  const [isPending, startTransition] = useTransition();
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const allReports = useMemo(() => {
    const list: ReporteFinanciero[] = [];
    if (store.currentReport) list.push(store.currentReport);
    for (const h of store.history) list.push(h);
    return list;
  }, [store.currentReport, store.history]);

  const availableYears = useMemo(() => {
    const set = new Set<number>([2026]);
    for (const r of allReports) {
      set.add(r.anio || 2026);
    }
    if (store.nextPeriod?.anio) {
      set.add(store.nextPeriod.anio);
    }
    return Array.from(set).sort((a, b) => b - a);
  }, [allReports, store.nextPeriod]);

  const defaultYear =
    store.currentReport?.anio ||
    store.history[0]?.anio ||
    availableYears[0] ||
    2026;
  const [openYear, setOpenYear] = useState<number>(defaultYear);

  const effectiveOpenYear = availableYears.includes(openYear)
    ? openYear
    : defaultYear;

  const yearFolders = useMemo(() => {
    return availableYears.map((anio) => {
      const reportsInYear = allReports
        .filter((r) => (r.anio || 2026) === anio)
        .sort(
          (a, b) =>
            TRIMESTRES_ORDEN.indexOf(a.trimestre) -
            TRIMESTRES_ORDEN.indexOf(b.trimestre)
        );

      const loadedTrimestres = new Set(reportsInYear.map((r) => r.trimestre));
      const hasActive = Boolean(
        store.currentReport && store.currentReport.anio === anio
      );

      return {
        anio,
        reports: reportsInYear,
        loadedCount: loadedTrimestres.size,
        hasActive,
      };
    });
  }, [availableYears, allReports, store.currentReport]);

  const openFolderData = useMemo(
    () => yearFolders.find((f) => f.anio === effectiveOpenYear) || yearFolders[0],
    [yearFolders, effectiveOpenYear]
  );

  const handleDelete = (reportId: string) => {
    startTransition(async () => {
      try {
        const res = await deleteHistoryReportAction(reportId);
        if (res.success && res.store) {
          onStoreUpdated(res.store);
          setConfirmDeleteId(null);
        }
      } catch {
        // Ignorar error transitorio
      }
    });
  };

  const handleReactivate = (reportId: string) => {
    startTransition(async () => {
      try {
        const res = await reactivateHistoryReportAction(reportId);
        if (res.success && res.store) {
          onStoreUpdated(res.store);
        }
      } catch {
        // Ignorar error transitorio
      }
    });
  };

  const renderPeriodCard = (
    report: ReporteFinanciero,
    isActive: boolean,
    trimesterNumber: number
  ) => {
    const isCurrentlyViewed = isActive
      ? !viewingReportId
      : viewingReportId === report.id;
    const finalizedDate = report.fechaCierre
      ? new Date(report.fechaCierre).toLocaleDateString('es-VE', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        })
      : null;
    const isConfirming = confirmDeleteId === report.id;

    return (
      <div
        key={report.id}
        className={`bg-white rounded-[22px] p-4 sm:p-5 border space-y-4 transition-all ${
          isActive
            ? 'border-purple-300/90 shadow-[0_6px_22px_-10px_rgba(104,56,168,0.28)]'
            : 'border-zinc-200/80 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.03)]'
        }`}
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-600">
                Trimestre {trimesterNumber}
              </span>

              {isActive ? (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-50 border border-purple-200 text-purple-800 text-[11px] font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-600 animate-pulse" />
                  Período en curso
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-semibold">
                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                  Período finalizado
                </span>
              )}

              {isCurrentlyViewed && (
                <span className="text-[10px] font-medium text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded-full">
                  En pantalla
                </span>
              )}
            </div>

            <h3 className="text-base sm:text-lg font-semibold text-zinc-900 tracking-tight">
              {report.trimestre} {report.anio}
            </h3>
            <p className="text-xs text-zinc-400 break-words">
              Archivo:{' '}
              <span className="text-zinc-600">{report.nombreArchivo}</span>
              {finalizedDate && (
                <>
                  {' '}
                  • Cerrado el {finalizedDate}
                  {report.cerradoPor ? ` por ${report.cerradoPor}` : ''}
                </>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onInspectReport(report.id, isActive)}
              className={`h-9 px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer ${
                isCurrentlyViewed
                  ? 'bg-zinc-900 text-white'
                  : 'bg-zinc-100 hover:bg-zinc-200/80 text-zinc-800'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>
                {isCurrentlyViewed ? 'Ver resumen' : 'Abrir dashboard'}
              </span>
            </button>

            {isActive ? (
              <button
                type="button"
                onClick={onOpenCloseModal}
                className="h-9 px-3.5 rounded-full bg-[#6838a8] hover:bg-[#582d90] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Terminar Trimestre</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleReactivate(report.id)}
                  title="Reactivar este período como el período en curso sin perder sus datos"
                  className="h-9 px-3 rounded-full bg-purple-50 hover:bg-purple-100 border border-purple-200/80 text-purple-800 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reactivar</span>
                </button>

                {isConfirming ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleDelete(report.id)}
                      className="h-9 px-3 rounded-full bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                    >
                      Confirmar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="h-9 px-2.5 rounded-full border border-zinc-200 text-zinc-500 text-xs cursor-pointer"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => setConfirmDeleteId(report.id)}
                    title="Eliminar período del historial"
                    className="w-9 h-9 rounded-full bg-zinc-100 hover:bg-rose-50 text-zinc-400 hover:text-rose-600 flex items-center justify-center transition cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Métricas consolidadas del período */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-zinc-50/90 border border-zinc-200/60 rounded-2xl p-3.5">
          <div>
            <span className="text-[10px] text-zinc-400 uppercase font-medium block">
              Ingresos
            </span>
            <span className="text-sm font-bold text-purple-700 tabular-nums">
              {formatBs(report.ingresosPagosBs)}
            </span>
            <span className="text-[10px] text-zinc-400 tabular-nums block">
              {formatUsd(report.ingresosPagosBs, tasaUsd)}
            </span>
          </div>

          <div>
            <span className="text-[10px] text-zinc-400 uppercase font-medium block">
              Gastos
            </span>
            <span className="text-sm font-bold text-rose-600 tabular-nums">
              {formatBs(report.totalGastosBs)}
            </span>
            <span className="text-[10px] text-zinc-400 tabular-nums block">
              {formatUsd(report.totalGastosBs, tasaUsd)}
            </span>
          </div>

          <div>
            <span className="text-[10px] text-zinc-400 uppercase font-medium block">
              Integrantes
            </span>
            <span className="text-sm font-bold text-zinc-900 tabular-nums">
              {report.totalIntegrantes} personas
            </span>
            <span className="text-[10px] text-zinc-400 tabular-nums block">
              {report.solventes} pagos confirmados
            </span>
          </div>

          <div>
            <span className="text-[10px] text-zinc-400 uppercase font-medium block">
              Saldo Neto
            </span>
            <span className="text-sm font-bold text-emerald-700 tabular-nums">
              {formatBs(report.saldoRestanteBs)}
            </span>
            <span className="text-[10px] text-zinc-400 tabular-nums block">
              {formatUsd(report.saldoRestanteBs, tasaUsd)}
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      {/* Cabecera + Grid de Carpetas por Año */}
      <div className="bg-white rounded-[24px] p-5 border border-zinc-200/70 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.03)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-50 border border-purple-200/70 text-purple-700 flex items-center justify-center shrink-0">
              <CalendarRange className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-zinc-900 tracking-tight">
                Carpetas de Finanzas por Año
              </h2>
              <p className="text-xs text-zinc-500">
                Cada año agrupa sus 3 trimestres (Enero – Abril, Abril – Julio y
                Septiembre – Diciembre). Al iniciar un nuevo año se genera su
                carpeta automáticamente.
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 bg-zinc-50 border border-zinc-200/80 rounded-full px-3.5 py-1.5 text-xs text-zinc-600 shrink-0 self-start sm:self-auto">
            <span className="text-zinc-400">Próximo período:</span>
            <strong className="text-purple-700 font-semibold">
              {store.nextPeriod.trimestre} {store.nextPeriod.anio}
            </strong>
          </div>
        </div>

        {/* Carpetas de Años (2026, 2027, ...) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-1">
          {yearFolders.map((folder) => {
            const isOpen = folder.anio === effectiveOpenYear;

            return (
              <button
                key={folder.anio}
                type="button"
                onClick={() => setOpenYear(folder.anio)}
                className="group text-left cursor-pointer focus:outline-none"
              >
                {/* Pestaña superior de carpeta */}
                <div
                  className={`w-24 h-2.5 ml-3 rounded-t-xl border-t border-x transition-colors ${
                    isOpen
                      ? 'bg-purple-100/90 border-purple-300'
                      : 'bg-zinc-100 border-zinc-200/90 group-hover:bg-purple-50 group-hover:border-purple-200'
                  }`}
                />
                {/* Cuerpo de la carpeta */}
                <div
                  className={`rounded-2xl rounded-tl-none p-4 border space-y-3 transition-all ${
                    isOpen
                      ? 'bg-gradient-to-br from-purple-50/90 via-white to-white border-purple-300 shadow-[0_8px_24px_-12px_rgba(104,56,168,0.35)]'
                      : 'bg-zinc-50/60 border-zinc-200/80 hover:bg-white hover:border-purple-200'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                          isOpen
                            ? 'bg-[#6838a8] text-white shadow-xs'
                            : 'bg-white border border-zinc-200/80 text-purple-700 group-hover:bg-purple-50'
                        }`}
                      >
                        {isOpen ? (
                          <FolderOpen className="w-5 h-5" />
                        ) : (
                          <Folder className="w-5 h-5" />
                        )}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-base font-bold text-zinc-900 tabular-nums">
                            Año {folder.anio}
                          </span>
                          {folder.hasActive && (
                            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#6838a8] text-white">
                              En curso
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-zinc-500 block">
                          {folder.loadedCount} de 3 trimestres cargados
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Mini indicadores de los 3 trimestres dentro de la carpeta */}
                  <div className="grid grid-cols-3 gap-1.5">
                    {TRIMESTRES_ORDEN.map((trimestre) => {
                      const match = folder.reports.find(
                        (r) => r.trimestre === trimestre
                      );
                      const isAct = Boolean(
                        match &&
                          store.currentReport &&
                          match.id === store.currentReport.id
                      );
                      return (
                        <span
                          key={trimestre}
                          className={`text-center py-1 px-1.5 rounded-lg text-[10px] font-semibold border truncate ${
                            isAct
                              ? 'bg-purple-100 border-purple-300 text-purple-900'
                              : match
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              : 'bg-white/70 border-dashed border-zinc-200 text-zinc-400'
                          }`}
                        >
                          {TRIMESTRE_SHORT_LABELS[trimestre]}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Contenido de la Carpeta Abierta (3 Trimestres en orden cronológico) */}
      {openFolderData && (
        <section className="bg-white/75 rounded-[26px] p-4 sm:p-5 border border-purple-200/70 space-y-4">
          {/* Cabecera de la carpeta abierta */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-zinc-200/70">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-800 flex items-center justify-center shrink-0">
                <FolderOpen className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-bold text-zinc-900">
                  Carpeta {openFolderData.anio} • Períodos Trimestrales
                </h3>
                <p className="text-[11px] text-zinc-500">
                  {openFolderData.loadedCount} de 3 trimestres con datos cargados
                  • Ordenados de Enero a Diciembre
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                onOpenUploadForPeriod({
                  trimestre: store.nextPeriod.trimestre,
                  anio: openFolderData.anio,
                })
              }
              className="h-9 px-3.5 rounded-full bg-white hover:bg-purple-50 border border-purple-200 text-purple-800 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Cargar Excel en {openFolderData.anio}</span>
            </button>
          </div>

          {/* Los 3 Trimestres del año en orden cronológico */}
          <div className="space-y-3">
            {TRIMESTRES_ORDEN.map((trimestre, idx) => {
              const matchingReports = openFolderData.reports.filter(
                (r) => r.trimestre === trimestre
              );

              if (matchingReports.length > 0) {
                return matchingReports.map((report) =>
                  renderPeriodCard(
                    report,
                    Boolean(
                      store.currentReport &&
                        report.id === store.currentReport.id
                    ),
                    idx + 1
                  )
                );
              }

              // Ranura vacía para trimestre aún sin archivo cargado
              return (
                <div
                  key={`${openFolderData.anio}-${trimestre}-empty`}
                  className="rounded-[20px] p-4 border border-dashed border-zinc-300/90 bg-zinc-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white border border-zinc-200 text-zinc-400 flex items-center justify-center shrink-0 font-mono text-xs font-bold">
                      T{idx + 1}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-zinc-700">
                          {trimestre} {openFolderData.anio}
                        </span>
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-zinc-200/70 text-zinc-500">
                          Sin archivo cargado
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-0.5">
                        Sube el Excel de este trimestre y se ubicará
                        automáticamente aquí dentro de la carpeta{' '}
                        {openFolderData.anio}.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onOpenUploadForPeriod({
                        trimestre,
                        anio: openFolderData.anio,
                      })
                    }
                    className="h-8 px-3.5 rounded-full bg-white hover:bg-purple-50 border border-zinc-200 hover:border-purple-300 text-xs font-semibold text-zinc-700 hover:text-purple-800 inline-flex items-center gap-1.5 transition cursor-pointer shrink-0 self-start sm:self-auto"
                  >
                    <UploadCloud className="w-3.5 h-3.5" />
                    <span>Cargar Excel</span>
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
