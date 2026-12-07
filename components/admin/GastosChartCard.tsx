'use client';

import React, { useMemo, useState } from 'react';
import { ArrowUpRight, BarChart3 } from 'lucide-react';
import { GastoOperativo, PagoIntegrante } from '@/lib/types';
import { formatBs, formatUsd } from './formatters';

interface GastosChartCardProps {
  gastos: GastoOperativo[];
  pagos: PagoIntegrante[];
  tasaUsd: number;
  onInspectGastos?: () => void;
}

interface ChartBarItem {
  id: string;
  shortLabel: string;
  fullLabel: string;
  montoBs: number;
  extra: string;
}

export default function GastosChartCard({
  gastos,
  pagos,
  tasaUsd,
  onInspectGastos,
}: GastosChartCardProps) {
  const [mode, setMode] = useState<'gastos' | 'aportes'>('gastos');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const gastosBars = useMemo<ChartBarItem[]>(() => {
    const sorted = [...gastos].sort((a, b) => b.montoBs - a.montoBs).slice(0, 7);
    return sorted.map((g) => ({
      id: g.id,
      shortLabel:
        g.concepto.length > 12
          ? `${g.concepto.replace(/^Gastos\s+/i, '').slice(0, 11)}…`
          : g.concepto,
      fullLabel: g.concepto,
      montoBs: g.montoBs,
      extra: `${g.porcentaje.toFixed(1)}% del gasto`,
    }));
  }, [gastos]);

  const aportesBars = useMemo<ChartBarItem[]>(() => {
    const sorted = [...pagos].sort((a, b) => b.montoBs - a.montoBs).slice(0, 7);
    return sorted.map((p) => {
      const fullName = `${p.nombre} ${p.apellido}`.trim();
      return {
        id: p.id,
        shortLabel: `${p.nombre.slice(0, 8)} ${p.apellido.slice(0, 1)}.`.trim(),
        fullLabel: fullName,
        montoBs: p.montoBs,
        extra: p.cedula ? `C.I. ${p.cedula}` : p.estado,
      };
    });
  }, [pagos]);

  const items = mode === 'gastos' ? gastosBars : aportesBars;
  const maxMonto = Math.max(...items.map((i) => i.montoBs), 1);

  const selectedItem =
    items.find((i) => i.id === selectedId) || items[0] || null;

  return (
    <div className="bg-white rounded-[24px] p-5 border border-zinc-200/70 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.03)] flex flex-col justify-between">
      {/* Cabecera */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-purple-50 text-[#6838a8] flex items-center justify-center shrink-0">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 leading-tight">
              {mode === 'gastos'
                ? 'Distribución de Gastos'
                : 'Mayores Aportes por Integrante'}
            </h2>
            <p className="text-[11px] text-zinc-400">
              {mode === 'gastos'
                ? 'Principales conceptos ejecutados en Bs.'
                : 'Top 7 aportes individuales registrados'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex bg-zinc-100/90 p-0.5 rounded-full border border-zinc-200/60">
            <button
              type="button"
              onClick={() => {
                setMode('gastos');
                setSelectedId(null);
              }}
              className={`px-3 py-1 rounded-full text-[11px] font-medium transition cursor-pointer ${
                mode === 'gastos'
                  ? 'bg-white text-zinc-900 shadow-2xs font-semibold'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              Gastos
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('aportes');
                setSelectedId(null);
              }}
              className={`px-3 py-1 rounded-full text-[11px] font-medium transition cursor-pointer ${
                mode === 'aportes'
                  ? 'bg-white text-zinc-900 shadow-2xs font-semibold'
                  : 'text-zinc-500 hover:text-zinc-900'
              }`}
            >
              Aportes
            </button>
          </div>

          {onInspectGastos && (
            <button
              type="button"
              onClick={onInspectGastos}
              title="Ver detalle completo de gastos"
              className="w-8 h-8 rounded-full border border-zinc-200 hover:bg-zinc-50 text-zinc-600 flex items-center justify-center transition cursor-pointer"
            >
              <ArrowUpRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Tooltip / Detalle seleccionado */}
      {selectedItem && (
        <div className="mb-4 rounded-2xl bg-[#faf8fd] border border-purple-100 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-zinc-900 truncate">
              {selectedItem.fullLabel}
            </p>
            <p className="text-[11px] text-purple-700 font-medium">
              {selectedItem.extra}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm font-bold text-zinc-900 tabular-nums">
              {formatBs(selectedItem.montoBs)}
            </p>
            <p className="text-[11px] text-zinc-400 tabular-nums">
              {formatUsd(selectedItem.montoBs, tasaUsd)}
            </p>
          </div>
        </div>
      )}

      {/* Barras interactivas */}
      {items.length === 0 ? (
        <div className="h-44 flex items-center justify-center text-xs text-zinc-400">
          Sin datos disponibles para graficar en este archivo.
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-2 items-end h-44 pt-2">
          {items.map((item, idx) => {
            const pctHeight = Math.max(
              14,
              Math.round((item.montoBs / maxMonto) * 100)
            );
            const isSelected = selectedItem?.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className="group flex flex-col items-center justify-end h-full gap-2 cursor-pointer focus:outline-none"
              >
                <span className="text-[10px] font-medium text-zinc-400 group-hover:text-zinc-700 tabular-nums transition">
                  {Math.round(item.montoBs / 1000)}k
                </span>
                <div className="w-full max-w-[38px] flex-1 flex items-end">
                  <div
                    style={{ height: `${pctHeight}%` }}
                    className={`w-full rounded-t-xl rounded-b-md transition-all duration-300 ${
                      isSelected
                        ? 'bg-gradient-to-t from-[#4c2488] to-[#7c3aed] shadow-sm'
                        : idx === 0
                        ? 'bg-[#6838a8]/80 group-hover:bg-[#6838a8]'
                        : 'bg-zinc-200/90 group-hover:bg-purple-300'
                    }`}
                  />
                </div>
                <span
                  className={`text-[10px] truncate w-full text-center transition ${
                    isSelected
                      ? 'font-semibold text-purple-800'
                      : 'text-zinc-500'
                  }`}
                  title={item.fullLabel}
                >
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
