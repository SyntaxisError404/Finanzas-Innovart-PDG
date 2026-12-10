'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  Mail,
  Search,
  Users,
} from 'lucide-react';
import { OtroIngreso, PagoIntegrante } from '@/lib/types';
import {
  formatBs,
  formatFechaDisplay,
  formatUsd,
  getInitials,
} from './formatters';

interface PagosTableCardProps {
  pagos: PagoIntegrante[];
  otrosIngresos?: OtroIngreso[];
  periodoLabel: string;
  tasaUsd: number;
  scrollMaxHeightClass?: string;
  onExpandAll?: () => void;
}

export default function PagosTableCard({
  pagos,
  otrosIngresos = [],
  periodoLabel,
  tasaUsd,
  scrollMaxHeightClass = 'max-h-[420px]',
  onExpandAll,
}: PagosTableCardProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'todos' | 'Pagado' | 'Pendiente'
  >('todos');

  const hasAnyIndividualDate = useMemo(
    () => pagos.some((p) => Boolean(p.fechaPago)),
    [pagos]
  );

  const filteredPagos = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return pagos.filter((p) => {
      if (statusFilter !== 'todos' && p.estado !== statusFilter) return false;
      if (!q) return true;

      const fullName = `${p.nombre} ${p.apellido}`.toLowerCase();
      const formattedFecha = p.fechaPago
        ? formatFechaDisplay(p.fechaPago).toLowerCase()
        : '';
      return (
        fullName.includes(q) ||
        p.cedula.toLowerCase().includes(q) ||
        p.correo.toLowerCase().includes(q) ||
        (p.fechaPago || '').toLowerCase().includes(q) ||
        formattedFecha.includes(q)
      );
    });
  }, [pagos, searchTerm, statusFilter]);

  const totalFiltradoBs = useMemo(
    () => filteredPagos.reduce((acc, p) => acc + p.montoBs, 0),
    [filteredPagos]
  );

  const solventesFiltrados = useMemo(
    () => filteredPagos.filter((p) => p.estado === 'Pagado').length,
    [filteredPagos]
  );

  const totalOtrosIngresosBs = useMemo(
    () => otrosIngresos.reduce((acc, o) => acc + o.montoBs, 0),
    [otrosIngresos]
  );

  const totalGeneralIngresosBs = totalFiltradoBs + totalOtrosIngresosBs;

  const scrollbarClasses =
    '[&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-zinc-200 hover:[&::-webkit-scrollbar-thumb]:bg-zinc-300';

  return (
    <div className="bg-white rounded-[24px] p-5 border border-zinc-200/70 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.03)] space-y-4">
      {/* Cabecera */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-purple-50 text-[#6838a8] flex items-center justify-center shrink-0">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-zinc-900 leading-tight">
              Relación de Pagos por Integrante
            </h2>
            <p className="text-[11px] text-zinc-400">
              {filteredPagos.length} de {pagos.length} integrantes •{' '}
              {formatBs(totalGeneralIngresosBs)} (
              {formatUsd(totalGeneralIngresosBs, tasaUsd)})
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Buscador */}
          <div className="relative flex-1 sm:flex-initial">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar C.I., nombre o correo..."
              className="w-full sm:w-56 h-8 pl-8 pr-3 rounded-full bg-zinc-100/80 border border-zinc-200/70 text-xs text-zinc-800 placeholder:text-zinc-400 focus:outline-none focus:bg-white focus:border-purple-400 transition"
            />
          </div>

          {/* Filtros de estado */}
          <div className="inline-flex bg-zinc-100/90 p-0.5 rounded-full border border-zinc-200/60">
            {(['todos', 'Pagado', 'Pendiente'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition cursor-pointer ${
                  statusFilter === status
                    ? 'bg-white text-zinc-900 shadow-2xs font-semibold'
                    : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                {status === 'todos' ? 'Todos' : status}
              </button>
            ))}
          </div>

          {onExpandAll && (
            <button
              type="button"
              onClick={onExpandAll}
              title="Abrir vista completa de Pagos"
              className="w-8 h-8 rounded-full border border-zinc-200 hover:bg-zinc-50 text-zinc-600 flex items-center justify-center transition cursor-pointer"
            >
              <ArrowUpRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Tabla */}
      <div
        className={`overflow-auto ${scrollMaxHeightClass} ${scrollbarClasses} rounded-2xl border border-zinc-100`}
      >
        <table className="w-full text-left border-collapse min-w-[700px]">
          <thead className="sticky top-0 z-10 bg-[#faf8fd] border-b border-zinc-200/70 text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
            <tr>
              <th className="py-2.5 px-3 w-10">#</th>
              <th className="py-2.5 px-3">Integrante</th>
              <th className="py-2.5 px-3">C.I.</th>
              <th className="py-2.5 px-3">Correo electrónico</th>
              <th className="py-2.5 px-3">
                {hasAnyIndividualDate ? 'Fecha de pago' : 'Período'}
              </th>
              <th className="py-2.5 px-3 text-right">Monto (Bs.)</th>
              <th className="py-2.5 px-3 text-center">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100 text-xs">
            {filteredPagos.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="py-10 text-center text-zinc-400 text-xs"
                >
                  No hay integrantes que coincidan con tu búsqueda.
                </td>
              </tr>
            ) : (
              filteredPagos.map((p) => {
                const fullName = `${p.nombre} ${p.apellido}`.trim();
                const isPagado = p.estado === 'Pagado';

                return (
                  <tr
                    key={p.id}
                    className="hover:bg-[#faf8fd]/70 transition-colors"
                  >
                    <td className="py-3 px-3 text-zinc-400 font-medium tabular-nums">
                      {p.numero}
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-full bg-purple-100/80 text-[#6838a8] text-[11px] font-bold flex items-center justify-center shrink-0">
                          {getInitials(fullName)}
                        </span>
                        <div>
                          <p className="font-semibold text-zinc-900">
                            {fullName}
                          </p>
                          {p.calificacion !== null && (
                            <p className="text-[10px] text-zinc-400">
                              Calificación: {p.calificacion.toFixed(1)}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-zinc-700 tabular-nums">
                      {p.cedula || '—'}
                    </td>
                    <td className="py-3 px-3">
                      {p.correo ? (
                        <span className="inline-flex items-center gap-1.5 text-zinc-600">
                          <Mail className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                          <span>{p.correo}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] text-amber-700 bg-amber-50 border border-amber-200/70 rounded-full px-2 py-0.5">
                          <AlertCircle className="w-3 h-3" />
                          Sin correo
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-zinc-700">
                      <div className="inline-flex items-center gap-1.5 text-xs font-medium">
                        <Calendar className="w-3.5 h-3.5 text-[#6838a8] shrink-0" />
                        <span>
                          {p.fechaPago
                            ? formatFechaDisplay(p.fechaPago)
                            : periodoLabel.split('|')[0]?.trim() || '—'}
                        </span>
                      </div>
                      {p.tasaReferencia && (
                        <p className="text-[10px] text-zinc-400 pl-5 tabular-nums">
                          BCV {p.divisaReferencia || 'USD'}:{' '}
                          {p.tasaReferencia.toLocaleString('es-VE', {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <p className="font-semibold text-zinc-900 tabular-nums">
                        {formatBs(p.montoBs)}
                      </p>
                      <p className="text-[10px] text-zinc-400 tabular-nums">
                        {p.divisaReferencia === 'EUR'
                          ? '5.00 € BCV'
                          : p.tasaReferencia
                          ? '$5.00 BCV'
                          : formatUsd(p.montoBs, tasaUsd)}
                      </p>
                    </td>
                    <td className="py-3 px-3 text-center">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                          isPagado
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/70'
                            : 'bg-amber-50 text-amber-700 border border-amber-200/70'
                        }`}
                      >
                        {isPagado ? (
                          <CheckCircle2 className="w-3 h-3" />
                        ) : (
                          <Clock className="w-3 h-3" />
                        )}
                        {p.estado}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
          <tfoot>
            <tr className="bg-[#f4f0fa]/80 border-t border-purple-200/70 text-xs font-bold text-zinc-900">
              <td colSpan={5} className="py-3 px-3">
                {otrosIngresos.length > 0
                  ? `SUBTOTAL APORTES INTEGRANTES (${filteredPagos.length})`
                  : `TOTAL RECAUDADO POR APORTES (${filteredPagos.length} ${
                      filteredPagos.length === 1 ? 'INTEGRANTE' : 'INTEGRANTES'
                    })`}
              </td>
              <td className="py-3 px-3 text-right tabular-nums">
                {formatBs(totalFiltradoBs)}
                <span className="block text-[10px] font-medium text-zinc-500">
                  {formatUsd(totalFiltradoBs, tasaUsd)}
                </span>
              </td>
              <td className="py-3 px-3 text-center tabular-nums text-purple-800">
                {solventesFiltrados} / {filteredPagos.length} Pagos
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {/* Otros ingresos adicionales del período (USDT, intereses bancarios, etc.) */}
      {otrosIngresos.length > 0 && (
        <div className="rounded-2xl border border-purple-200/70 bg-[#faf8fd] p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-zinc-800">
              Otros Ingresos Registrados ({otrosIngresos.length})
            </span>
            <span className="text-xs font-bold text-purple-800 tabular-nums">
              +{formatBs(totalOtrosIngresosBs)} (
              {formatUsd(totalOtrosIngresosBs, tasaUsd)})
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {otrosIngresos.map((item) => (
              <div
                key={item.id}
                className="rounded-xl bg-white border border-zinc-200/70 px-3 py-2 flex items-center justify-between gap-2 text-xs"
              >
                <span className="text-zinc-700 truncate">
                  <span className="text-zinc-400 font-mono mr-1.5">
                    #{item.numero}
                  </span>
                  {item.descripcion}
                </span>
                <span className="font-semibold text-zinc-900 tabular-nums shrink-0">
                  {formatBs(item.montoBs)}
                </span>
              </div>
            ))}
          </div>
          <div className="pt-2 border-t border-purple-200/60 flex items-center justify-between text-xs font-bold text-zinc-900">
            <span>TOTAL GENERAL RECAUDADO (APORTES + OTROS INGRESOS)</span>
            <span className="text-[#6838a8] tabular-nums">
              {formatBs(totalGeneralIngresosBs)} (
              {formatUsd(totalGeneralIngresosBs, tasaUsd)})
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
