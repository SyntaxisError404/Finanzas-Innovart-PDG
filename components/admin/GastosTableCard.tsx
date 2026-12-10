'use client';

import React, { useMemo, useState } from 'react';
import { Receipt, Search, Wallet } from 'lucide-react';
import { ReporteFinanciero } from '@/lib/types';
import { formatBs, formatFechaDisplay, formatUsd } from './formatters';

interface GastosTableCardProps {
  report: ReporteFinanciero;
  tasaUsd: number;
}

export default function GastosTableCard({
  report,
  tasaUsd,
}: GastosTableCardProps) {
  const [searchTerm, setSearchTerm] = useState('');

  const hasAnyDate = useMemo(
    () => report.gastos.some((g) => Boolean(g.fechaGasto)),
    [report.gastos]
  );

  const filteredGastos = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return report.gastos;
    return report.gastos.filter(
      (g) =>
        g.concepto.toLowerCase().includes(q) ||
        (g.fechaGasto || '').toLowerCase().includes(q)
    );
  }, [report.gastos, searchTerm]);

  const totalFondosDisponibles =
    report.saldoInicialBs + report.ingresosPagosBs;
  const pctEjecutado =
    totalFondosDisponibles > 0
      ? Math.round((report.totalGastosBs / totalFondosDisponibles) * 1000) / 10
      : 0;
  const pctRestante =
    totalFondosDisponibles > 0
      ? Math.round((report.saldoRestanteBs / totalFondosDisponibles) * 1000) /
        10
      : 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
      {/* Desglose de gastos */}
      <div className="lg:col-span-2 bg-white rounded-[24px] p-5 border border-zinc-200/70 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.03)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-purple-50 text-[#6838a8] flex items-center justify-center shrink-0">
              <Receipt className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-zinc-900 leading-tight">
                Desglose de Gastos Operativos y de Proyecto
              </h2>
              <p className="text-[11px] text-zinc-400">
                {report.gastos.length} conceptos ejecutados • Total{' '}
                {formatBs(report.totalGastosBs)}
              </p>
            </div>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar concepto..."
              className="w-full sm:w-52 h-8 pl-8 pr-3 rounded-full bg-zinc-100/80 border border-zinc-200/70 text-xs text-zinc-800 placeholder:text-zinc-400 focus:outline-none focus:bg-white focus:border-purple-400 transition"
            />
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-zinc-100">
          <table className="w-full text-left border-collapse min-w-[520px]">
            <thead className="bg-[#faf8fd] border-b border-zinc-200/70 text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
              <tr>
                <th className="py-2.5 px-3 w-10">#</th>
                <th className="py-2.5 px-3">Concepto / Descripción</th>
                {hasAnyDate && <th className="py-2.5 px-3">Fecha</th>}
                <th className="py-2.5 px-3 text-right">Monto (Bs.)</th>
                <th className="py-2.5 px-3 w-44">% del Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 text-xs">
              {filteredGastos.length === 0 ? (
                <tr>
                  <td
                    colSpan={hasAnyDate ? 5 : 4}
                    className="py-10 text-center text-zinc-400"
                  >
                    No hay gastos que coincidan con la búsqueda.
                  </td>
                </tr>
              ) : (
                filteredGastos.map((g) => (
                  <tr
                    key={g.id}
                    className="hover:bg-[#faf8fd]/70 transition-colors"
                  >
                    <td className="py-3 px-3 text-zinc-400 font-medium tabular-nums">
                      {g.numero}
                    </td>
                    <td className="py-3 px-3 font-medium text-zinc-900">
                      {g.concepto}
                    </td>
                    {hasAnyDate && (
                      <td className="py-3 px-3 text-zinc-500">
                        {formatFechaDisplay(g.fechaGasto)}
                      </td>
                    )}
                    <td className="py-3 px-3 text-right">
                      <p className="font-semibold text-zinc-900 tabular-nums">
                        {formatBs(g.montoBs)}
                      </p>
                      <p className="text-[10px] text-zinc-400 tabular-nums">
                        {formatUsd(g.montoBs, tasaUsd)}
                      </p>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-zinc-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#5b21b6] to-[#9333ea]"
                            style={{
                              width: `${Math.min(100, Math.max(3, g.porcentaje))}%`,
                            }}
                          />
                        </div>
                        <span className="w-11 text-right font-semibold text-zinc-700 tabular-nums text-[11px]">
                          {g.porcentaje.toFixed(1)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot>
              <tr className="bg-[#f4f0fa]/80 border-t border-purple-200/70 text-xs font-bold text-zinc-900">
                <td colSpan={hasAnyDate ? 3 : 2} className="py-3 px-3">
                  TOTAL GASTOS EJECUTADOS
                </td>
                <td className="py-3 px-3 text-right tabular-nums">
                  {formatBs(report.totalGastosBs)}
                  <span className="block text-[10px] font-medium text-zinc-500">
                    {formatUsd(report.totalGastosBs, tasaUsd)}
                  </span>
                </td>
                <td className="py-3 px-3 text-right pr-3 tabular-nums text-purple-800">
                  100.0%
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Cuadre de Caja */}
      <div className="bg-white rounded-[24px] p-5 border border-zinc-200/70 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.03)] flex flex-col justify-between space-y-4">
        <div className="space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <Wallet className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-zinc-900 leading-tight">
                Cuadre de Caja
              </h2>
              <p className="text-[11px] text-zinc-400">
                Ingresos vs. Egresos del período
              </p>
            </div>
          </div>

          <div className="space-y-2.5 pt-1">
            <div className="rounded-2xl bg-[#faf8fd] border border-zinc-200/60 p-3.5 flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] text-zinc-500">Saldo Inicial en Caja</p>
                <p className="text-sm font-semibold text-zinc-900 tabular-nums">
                  {formatBs(report.saldoInicialBs)}
                </p>
              </div>
              <span className="text-[11px] text-zinc-400 tabular-nums">
                {formatUsd(report.saldoInicialBs, tasaUsd)}
              </span>
            </div>

            <div className="rounded-2xl bg-[#faf8fd] border border-zinc-200/60 p-3.5 flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] text-zinc-500">
                  (+) Ingresos por Pagos ({report.solventes}/{report.totalIntegrantes})
                </p>
                <p className="text-sm font-semibold text-zinc-900 tabular-nums">
                  {formatBs(report.ingresosPagosBs)}
                </p>
              </div>
              <span className="text-[11px] text-zinc-400 tabular-nums">
                {formatUsd(report.ingresosPagosBs, tasaUsd)}
              </span>
            </div>

            <div className="rounded-2xl bg-purple-50/60 border border-purple-200/60 p-3.5 flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] text-purple-800 font-medium">
                  (=) Total Fondos Disponibles
                </p>
                <p className="text-sm font-bold text-zinc-900 tabular-nums">
                  {formatBs(totalFondosDisponibles)}
                </p>
              </div>
              <span className="text-[11px] font-semibold text-purple-700">
                100.0%
              </span>
            </div>

            <div className="rounded-2xl bg-amber-50/70 border border-amber-200/60 p-3.5 flex items-center justify-between gap-2">
              <div>
                <p className="text-[11px] text-amber-800 font-medium">
                  (-) Total Gastos Ejecutados
                </p>
                <p className="text-sm font-bold text-zinc-900 tabular-nums">
                  {formatBs(report.totalGastosBs)}
                </p>
              </div>
              <span className="text-[11px] font-semibold text-amber-700 tabular-nums">
                {pctEjecutado.toFixed(1)}%
              </span>
            </div>
          </div>
        </div>

        {/* Saldo neto restante */}
        <div
          className={`rounded-2xl p-4 border ${
            report.saldoRestanteBs >= 0
              ? 'bg-emerald-50/90 border-emerald-200'
              : 'bg-rose-50/90 border-rose-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-700">
              (=) SALDO NETO EN CAJA
            </span>
            <span
              className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                report.saldoRestanteBs >= 0
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-rose-100 text-rose-800'
              }`}
            >
              {pctRestante.toFixed(1)}%
            </span>
          </div>
          <p className="mt-1.5 text-xl font-bold text-zinc-900 tabular-nums">
            {formatBs(report.saldoRestanteBs)}
          </p>
          <p className="text-xs text-zinc-500 tabular-nums">
            Equivalente a {formatUsd(report.saldoRestanteBs, tasaUsd)}
          </p>
        </div>

        {/* Cuentas en Divisa / USDT / Implementos si vienen en el Excel */}
        {report.cuentasDivisa && report.cuentasDivisa.length > 0 && (
          <div className="space-y-2 pt-1">
            {report.cuentasDivisa.map((c) => (
              <div
                key={c.titulo}
                className="rounded-2xl bg-[#faf8fd] border border-zinc-200/70 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-zinc-800 truncate text-[11px]">
                    {c.titulo}
                  </p>
                  <p className="text-[10px] text-zinc-400 tabular-nums">
                    Inicial ${c.montoInicialUsd.toFixed(2)} • Gastos $
                    {c.gastosUsd.toFixed(2)}
                  </p>
                </div>
                <span className="font-bold text-emerald-700 tabular-nums shrink-0">
                  ${c.saldoNetoUsd.toFixed(2)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
