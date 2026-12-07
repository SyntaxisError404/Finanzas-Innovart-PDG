'use client';

import React, { useMemo, useState } from 'react';
import {
  Archive,
  ChevronDown,
  ChevronRight,
  Eye,
  Folder,
  FolderOpen,
  Trash2,
} from 'lucide-react';
import { TRIMESTRES_ORDEN } from '@/lib/trimesters';
import type { ReporteFinanciero } from '@/lib/types';
import { formatBs, formatUsd } from './formatters';

interface HistorialFoldersViewProps {
  history: ReporteFinanciero[];
  tasaUsd: number;
  onInspectReport: (reportId: string) => void;
  onDeleteReport: (reportId: string) => void;
}

export default function HistorialFoldersView({
  history,
  tasaUsd,
  onInspectReport,
  onDeleteReport,
}: HistorialFoldersViewProps) {
  const yearGroups = useMemo(() => {
    const map = new Map<number, ReporteFinanciero[]>();
    for (const item of history) {
      const yr = item.anio || 2026;
      const list = map.get(yr) || [];
      list.push(item);
      map.set(yr, list);
    }

    const years = Array.from(map.keys()).sort((a, b) => b - a);
    return years.map((year) => {
      const items = (map.get(year) || []).sort(
        (a, b) =>
          TRIMESTRES_ORDEN.indexOf(a.trimestre) -
          TRIMESTRES_ORDEN.indexOf(b.trimestre)
      );
      const totalIngresos = items.reduce((s, r) => s + r.ingresosPagosBs, 0);
      const totalGastos = items.reduce((s, r) => s + r.totalGastosBs, 0);
      return { year, items, totalIngresos, totalGastos };
    });
  }, [history]);

  const [openYears, setOpenYears] = useState<Record<number, boolean>>(() => {
    const initial: Record<number, boolean> = {};
    if (yearGroups[0]) {
      initial[yearGroups[0].year] = true;
    }
    return initial;
  });

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const toggleYear = (year: number) => {
    setOpenYears((prev) => ({ ...prev, [year]: !prev[year] }));
  };

  if (history.length === 0) {
    return (
      <div className="bg-white rounded-[24px] p-10 border border-zinc-200/70 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.03)] text-center space-y-3">
        <div className="w-12 h-12 rounded-2xl bg-purple-50 text-[#6838a8] flex items-center justify-center mx-auto">
          <Archive className="w-6 h-6" />
        </div>
        <h2 className="text-base font-semibold text-zinc-900">
          Historial de trimestres vacío
        </h2>
        <p className="text-xs text-zinc-500 max-w-md mx-auto">
          Cuando presiones <strong>Terminar Trimestre</strong>, el reporte del
          período actual se guardará aquí automáticamente organizado en carpetas
          por año (2026, 2027, etc.).
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-[24px] p-5 border border-zinc-200/70 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.03)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-purple-50 text-[#6838a8] flex items-center justify-center shrink-0">
            <Archive className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-zinc-900">
              Historial de Trimestres por Año
            </h2>
            <p className="text-[11px] text-zinc-400">
              {yearGroups.length}{' '}
              {yearGroups.length === 1 ? 'carpeta anual' : 'carpetas anuales'} •{' '}
              {history.length}{' '}
              {history.length === 1
                ? 'trimestre archivado'
                : 'trimestres archivados'}
            </p>
          </div>
        </div>
      </div>

      {/* Carpetas por año */}
      <div className="space-y-3.5">
        {yearGroups.map((group) => {
          const isOpen = Boolean(openYears[group.year]);
          return (
            <div
              key={group.year}
              className="bg-white rounded-[24px] border border-zinc-200/80 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.03)] overflow-hidden"
            >
              {/* Encabezado de carpeta anual */}
              <button
                type="button"
                onClick={() => toggleYear(group.year)}
                className="w-full px-5 py-4 flex flex-wrap items-center justify-between gap-3 hover:bg-[#faf8fd]/80 transition text-left cursor-pointer"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-10 h-10 rounded-2xl flex items-center justify-center transition ${
                      isOpen
                        ? 'bg-[#6838a8] text-white shadow-xs'
                        : 'bg-purple-50 text-[#6838a8]'
                    }`}
                  >
                    {isOpen ? (
                      <FolderOpen className="w-5 h-5" />
                    ) : (
                      <Folder className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-base font-bold text-zinc-900 tabular-nums">
                        Año {group.year}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-purple-50 text-[#6838a8] text-[10px] font-semibold">
                        {group.items.length}{' '}
                        {group.items.length === 1 ? 'trimestre' : 'trimestres'}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400">
                      Ingresos acumulados: {formatBs(group.totalIngresos)} •
                      Gastos: {formatBs(group.totalGastos)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-zinc-400">
                  <span className="text-xs font-medium hidden sm:inline">
                    {isOpen ? 'Ocultar carpeta' : 'Abrir carpeta'}
                  </span>
                  {isOpen ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronRight className="w-4 h-4" />
                  )}
                </div>
              </button>

              {/* Contenido de la carpeta: Trimestres del año */}
              {isOpen && (
                <div className="px-5 pb-5 pt-2 border-t border-zinc-100 bg-[#fafafa]/70 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                  {group.items.map((rep) => {
                    const isConfirming = confirmDeleteId === rep.id;
                    return (
                      <div
                        key={rep.id}
                        className="bg-white rounded-2xl p-4 border border-zinc-200/80 hover:border-purple-300 transition flex flex-col justify-between gap-3.5"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6838a8]">
                              <Folder className="w-3.5 h-3.5" />
                              {rep.trimestre}
                            </span>
                            <span className="text-[10px] font-medium text-zinc-400 tabular-nums">
                              {rep.anio}
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-500">
                            {rep.solventes}/{rep.totalIntegrantes} solventes •{' '}
                            {rep.gastos.length} gastos
                          </p>
                          {rep.fechaCierre && (
                            <p className="text-[10px] text-zinc-400">
                              Cerrado el{' '}
                              {new Date(rep.fechaCierre).toLocaleDateString(
                                'es-VE'
                              )}
                              {rep.cerradoPor ? ` por ${rep.cerradoPor}` : ''}
                            </p>
                          )}
                        </div>

                        <div className="grid grid-cols-3 gap-2 rounded-xl bg-[#faf8fd] border border-zinc-100 p-2.5 text-[11px]">
                          <div>
                            <span className="text-zinc-400 block">Ingresos</span>
                            <span className="font-semibold text-zinc-900 tabular-nums">
                              {formatBs(rep.ingresosPagosBs)}
                            </span>
                          </div>
                          <div>
                            <span className="text-zinc-400 block">Gastos</span>
                            <span className="font-semibold text-amber-700 tabular-nums">
                              {formatBs(rep.totalGastosBs)}
                            </span>
                          </div>
                          <div>
                            <span className="text-zinc-400 block">Saldo</span>
                            <span className="font-semibold text-emerald-700 tabular-nums">
                              {formatBs(rep.saldoRestanteBs)}
                            </span>
                            <span className="block text-[9px] text-zinc-400 tabular-nums">
                              {formatUsd(rep.saldoRestanteBs, tasaUsd)}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          {isConfirming ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteReport(rep.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="h-8 px-2.5 rounded-full bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
                              >
                                Confirmar
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="h-8 px-2.5 rounded-full border border-zinc-200 text-zinc-500 text-[11px] cursor-pointer"
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(rep.id)}
                              title="Eliminar del historial"
                              className="w-8 h-8 rounded-full border border-zinc-200 hover:border-rose-300 hover:bg-rose-50 text-zinc-400 hover:text-rose-600 flex items-center justify-center transition cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => onInspectReport(rep.id)}
                            className="h-8 px-3.5 rounded-full bg-[#6838a8] hover:bg-[#572c91] text-white text-[11px] font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Ver dashboard</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
