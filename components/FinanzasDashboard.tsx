'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Archive,
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  Check,
  CheckCircle2,
  DollarSign,
  Download,
  Edit2,
  FileSpreadsheet,
  FolderArchive,
  LayoutGrid,
  LogOut,
  PiggyBank,
  Receipt,
  TrendingDown,
  Upload,
  Users,
  Wallet,
  Wifi,
  X,
} from 'lucide-react';
import { logoutAction } from '@/app/actions/auth';
import { deleteHistoryReportAction } from '@/app/actions/finanzas';
import type { FinanzasStore, ReporteFinanciero } from '@/lib/types';
import {
  buildFinanzasCsv,
  formatBs,
  formatUsd,
} from './admin/formatters';
import GastosChartCard from './admin/GastosChartCard';
import PagosTableCard from './admin/PagosTableCard';
import GastosTableCard from './admin/GastosTableCard';
import ExcelUploadModal from './admin/ExcelUploadModal';
import CloseTrimesterModal from './admin/CloseTrimesterModal';
import HistorialFoldersView from './admin/HistorialFoldersView';

interface FinanzasDashboardProps {
  initialStore: FinanzasStore;
  tasaUsdInicial?: number;
  isBcvLive?: boolean;
  currentUsername?: string;
}

type DashboardTab = 'resumen' | 'pagos' | 'gastos' | 'historial';

const TASA_STORAGE_KEY = 'innovart_finanzas_tasa_manual';

export default function FinanzasDashboard({
  initialStore,
  tasaUsdInicial = 50,
  isBcvLive = false,
  currentUsername = 'Admin',
}: FinanzasDashboardProps) {
  const router = useRouter();
  const [store, setStore] = useState<FinanzasStore>(initialStore);
  const [activeTab, setActiveTab] = useState<DashboardTab>('resumen');
  const [viewingHistoryId, setViewingHistoryId] = useState<string | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showCloseModal, setShowCloseModal] = useState(false);

  // Tasa Bs / USD editable en vivo
  const [tasaUsd, setTasaUsd] = useState<number>(
    tasaUsdInicial > 0 ? tasaUsdInicial : 50
  );
  const [editingTasa, setEditingTasa] = useState(false);
  const [tasaDraft, setTasaDraft] = useState(
    String(tasaUsdInicial > 0 ? tasaUsdInicial : 50)
  );

  useEffect(() => {
    setStore(initialStore);
  }, [initialStore]);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(TASA_STORAGE_KEY);
      if (saved) {
        const parsed = parseFloat(saved);
        if (!Number.isNaN(parsed) && parsed > 0) {
          setTasaUsd(parsed);
          setTasaDraft(String(parsed));
        }
      }
    } catch {
      // Ignorar si almacenamiento está bloqueado
    }
  }, []);

  const inspectedHistoryReport: ReporteFinanciero | null = viewingHistoryId
    ? store.history.find((h) => h.id === viewingHistoryId) || null
    : null;

  const isViewingHistory = Boolean(inspectedHistoryReport);
  const activeReport: ReporteFinanciero | null =
    inspectedHistoryReport || store.currentReport;

  const handleResetBcvTasa = () => {
    setTasaUsd(tasaUsdInicial > 0 ? tasaUsdInicial : 50);
    setTasaDraft(String(tasaUsdInicial > 0 ? tasaUsdInicial : 50));
    try {
      window.localStorage.removeItem(TASA_STORAGE_KEY);
    } catch {
      // Ignorar
    }
    setEditingTasa(false);
  };

  const handleSaveTasa = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const parsed = parseFloat(tasaDraft);
    if (!Number.isNaN(parsed) && parsed > 0) {
      setTasaUsd(parsed);
      try {
        window.localStorage.setItem(TASA_STORAGE_KEY, String(parsed));
      } catch {
        // Ignorar
      }
    }
    setEditingTasa(false);
  };

  const handleExportCsv = () => {
    if (!activeReport) return;
    const csv = buildFinanzasCsv(activeReport, tasaUsd);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `innovart-${activeReport.trimestre.replace(/\s+/g, '-').toLowerCase()}-${activeReport.anio}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDeleteHistory = async (reportId: string) => {
    const res = await deleteHistoryReportAction(reportId);
    if (res.success && res.store) {
      setStore(res.store);
      if (viewingHistoryId === reportId) {
        setViewingHistoryId(null);
      }
      router.refresh();
    }
  };

  const totalFondos = activeReport
    ? activeReport.saldoInicialBs + activeReport.ingresosPagosBs
    : 0;
  const pctEjecutado =
    activeReport && totalFondos > 0
      ? Math.round((activeReport.totalGastosBs / totalFondos) * 1000) / 10
      : 0;
  const pctRestante =
    activeReport && totalFondos > 0
      ? Math.round((activeReport.saldoRestanteBs / totalFondos) * 1000) / 10
      : 0;
  const pctSolvencia =
    activeReport && activeReport.totalIntegrantes > 0
      ? Math.round(
          (activeReport.solventes / activeReport.totalIntegrantes) * 100
        )
      : 0;

  const navItems: {
    id: DashboardTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    {
      id: 'resumen',
      label: 'Resumen',
      icon: <LayoutGrid className="w-4 h-4" />,
    },
    { id: 'pagos', label: 'Pagos', icon: <Users className="w-4 h-4" /> },
    { id: 'gastos', label: 'Gastos', icon: <Receipt className="w-4 h-4" /> },
    {
      id: 'historial',
      label: 'Historial',
      icon: <FolderArchive className="w-4 h-4" />,
      badge: store.history.length > 0 ? store.history.length : undefined,
    },
  ];

  const defaultUploadPeriod = store.currentReport
    ? {
        trimestre: store.currentReport.trimestre,
        anio: store.currentReport.anio,
      }
    : store.nextPeriod;

  return (
    <div className="min-h-screen bg-[#f2f4f6] text-zinc-900 font-sans antialiased p-2 sm:p-4 lg:p-6">
      <div className="max-w-[1280px] mx-auto bg-[#fafafa] rounded-[24px] sm:rounded-[32px] border border-zinc-200/80 shadow-[0_12px_40px_-16px_rgba(0,0,0,0.08)] p-3.5 sm:p-6 space-y-5">
        {/* =====================================================================
            BARRA SUPERIOR
            ===================================================================== */}
        <header className="bg-white rounded-full px-3 sm:px-5 py-2 border border-zinc-200/70 shadow-[0_2px_8px_-2px_rgba(0,0,0,0.03)] flex items-center justify-between gap-2">
          {/* Logo Marca INNOVART */}
          <div className="flex items-center gap-2.5 pl-1">
            <img
              src="/logo.png"
              alt="INNOVART"
              className="w-8 h-8 rounded-lg object-cover shadow-xs shrink-0 border border-purple-200/50"
            />
            <div className="leading-tight">
              <span className="font-semibold text-sm sm:text-base text-zinc-900 tracking-tight block">
                INNOVART
              </span>
              <span className="text-[10px] text-zinc-400 hidden sm:block">
                Gestión Financiera • Excel
              </span>
            </div>
          </div>

          {/* Tabs centrales (Desktop) */}
          <nav className="hidden md:flex items-center bg-zinc-100/85 p-1 rounded-full border border-zinc-200/50 gap-1">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`px-4 py-1.5 rounded-full text-xs font-medium inline-flex items-center gap-1.5 transition cursor-pointer ${
                    isActive
                      ? 'bg-white text-zinc-900 shadow-2xs font-semibold'
                      : 'text-zinc-500 hover:text-zinc-900'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.badge !== undefined && (
                    <span className="px-1.5 py-0.2 rounded-full bg-purple-100 text-[#6838a8] text-[10px] font-bold tabular-nums">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Controles derechos */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {!isViewingHistory && (
              <button
                type="button"
                onClick={() => setShowUploadModal(true)}
                className="h-9 px-3.5 rounded-full bg-[#6838a8] hover:bg-[#572c91] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition shadow-xs cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Cargar Excel</span>
              </button>
            )}

            {activeReport && (
              <button
                type="button"
                onClick={handleExportCsv}
                title="Descargar reporte CSV"
                className="w-9 h-9 rounded-full bg-zinc-100/80 hover:bg-zinc-200/70 text-zinc-600 flex items-center justify-center transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
              </button>
            )}

            <form action={logoutAction}>
              <button
                type="submit"
                title="Cerrar sesión"
                className="h-9 px-3 rounded-full bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium inline-flex items-center gap-1.5 transition shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Salir</span>
              </button>
            </form>
          </div>
        </header>

        {/* Navegación móvil (< md) */}
        <nav className="flex md:hidden items-center bg-white p-1 rounded-full border border-zinc-200/80 gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex-1 py-1.5 px-3 rounded-full text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition cursor-pointer ${
                  isActive
                    ? 'bg-[#6838a8] text-white shadow-2xs font-semibold'
                    : 'text-zinc-500 hover:text-zinc-900'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* =====================================================================
            CUERPO CON RAIL IZQUIERDO + ÁREA PRINCIPAL
            ===================================================================== */}
        <div className="flex gap-5 items-stretch">
          {/* Rail flotante izquierdo (Desktop) */}
          <aside className="hidden lg:flex flex-col justify-between items-center w-13 shrink-0 py-1 gap-4">
            <div className="bg-white border border-zinc-200/70 rounded-full p-1.5 shadow-2xs flex flex-col gap-1.5">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    title={item.label}
                    className={`w-9 h-9 rounded-full flex items-center justify-center transition cursor-pointer ${
                      isActive
                        ? 'bg-[#6838a8] text-white shadow-sm'
                        : 'text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900'
                    }`}
                  >
                    {item.icon}
                  </button>
                );
              })}
            </div>

            <div className="bg-white border border-zinc-200/70 rounded-full p-1.5 shadow-2xs flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => setShowUploadModal(true)}
                title="Subir archivo Excel"
                className="w-9 h-9 rounded-full flex items-center justify-center text-[#6838a8] hover:bg-purple-50 transition cursor-pointer"
              >
                <Upload className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setEditingTasa((prev) => !prev)}
                title="Ajustar tasa Bs / USD"
                className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 transition cursor-pointer"
              >
                <DollarSign className="w-4 h-4" />
              </button>
              {activeReport && (
                <button
                  type="button"
                  onClick={handleExportCsv}
                  title="Descargar reporte CSV"
                  className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 transition cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="bg-white border border-zinc-200/70 rounded-full p-1.5 shadow-2xs flex flex-col gap-1.5">
              <form action={logoutAction}>
                <button
                  type="submit"
                  title="Cerrar sesión"
                  className="w-9 h-9 rounded-full flex items-center justify-center text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 transition cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </form>
            </div>
          </aside>

          {/* Contenido Principal */}
          <div className="flex-1 min-w-0 space-y-5">
            {/* Banner cuando se inspecciona un trimestre archivado */}
            {isViewingHistory && activeReport && (
              <div className="rounded-2xl bg-[#f4f0fa] border border-purple-300/70 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 text-xs">
                  <Archive className="w-4 h-4 text-[#6838a8] shrink-0" />
                  <span className="text-zinc-700">
                    Viendo trimestre archivado:{' '}
                    <strong className="text-zinc-900">
                      {activeReport.trimestre} {activeReport.anio}
                    </strong>{' '}
                    (Solo lectura)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setViewingHistoryId(null)}
                  className="h-8 px-3.5 rounded-full bg-[#6838a8] hover:bg-[#572c91] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Volver al trimestre actual</span>
                </button>
              </div>
            )}

            {/* Fila de Saludo, Período, Tasa BCV y Botón Terminar Trimestre */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-2xl sm:text-[28px] font-semibold text-zinc-900 tracking-tight leading-tight">
                  Bienvenido,{' '}
                  <span className="text-zinc-400 font-normal">
                    {currentUsername}
                  </span>
                </h1>
                <div className="flex flex-wrap items-center gap-2 mt-1">
                  <span className="inline-flex items-center gap-1.5 text-xs text-zinc-500">
                    <Calendar className="w-3.5 h-3.5 text-[#6838a8]" />
                    <span>
                      {activeReport
                        ? activeReport.periodo
                        : `Próximo trimestre: ${store.nextPeriod.trimestre} ${store.nextPeriod.anio}`}
                    </span>
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Botón Terminar Trimestre (solo en trimestre activo) */}
                {!isViewingHistory && store.currentReport && (
                  <button
                    type="button"
                    onClick={() => setShowCloseModal(true)}
                    className="h-9 px-3.5 rounded-full bg-amber-50 hover:bg-amber-100 border border-amber-300/80 text-amber-900 text-xs font-semibold inline-flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <Archive className="w-3.5 h-3.5 text-amber-700" />
                    <span>Terminar Trimestre</span>
                  </button>
                )}

                {editingTasa ? (
                  <form
                    onSubmit={handleSaveTasa}
                    className="inline-flex items-center gap-1.5 bg-white border border-purple-500 rounded-full px-3 py-1 shadow-xs"
                  >
                    <span className="text-[11px] font-medium text-zinc-500">
                      Bs/$:
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={tasaDraft}
                      onChange={(e) => setTasaDraft(e.target.value)}
                      className="w-16 text-xs font-semibold text-zinc-900 bg-transparent focus:outline-none tabular-nums"
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="w-6 h-6 rounded-full bg-[#6838a8] text-white flex items-center justify-center cursor-pointer"
                    >
                      <Check className="w-3 h-3" />
                    </button>
                    {isBcvLive && (
                      <button
                        type="button"
                        onClick={handleResetBcvTasa}
                        title="Usar tasa oficial BCV"
                        className="px-2 h-6 rounded-full bg-purple-50 text-[#6838a8] text-[10px] font-semibold hover:bg-purple-100 transition cursor-pointer"
                      >
                        BCV
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setEditingTasa(false)}
                      className="w-6 h-6 rounded-full bg-zinc-100 text-zinc-500 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setTasaDraft(String(tasaUsd));
                      setEditingTasa(true);
                    }}
                    className="h-9 px-3.5 rounded-full bg-white border border-zinc-200/80 hover:border-purple-300 text-xs font-medium text-zinc-700 inline-flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
                  >
                    <span className="text-zinc-400">
                      {isBcvLive ? 'BCV:' : 'Tasa:'}
                    </span>
                    <span className="font-semibold text-zinc-900 tabular-nums">
                      {tasaUsd.toLocaleString('es-VE', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{' '}
                      Bs/$
                    </span>
                    <Edit2 className="w-3 h-3 text-zinc-400" />
                  </button>
                )}
              </div>
            </div>

            {/* =================================================================
                VISTA HISTORIAL (CARPETAS POR AÑO)
                ================================================================= */}
            {activeTab === 'historial' && (
              <HistorialFoldersView
                history={store.history}
                tasaUsd={tasaUsd}
                onInspectReport={(reportId) => {
                  setViewingHistoryId(reportId);
                  setActiveTab('resumen');
                }}
                onDeleteReport={handleDeleteHistory}
              />
            )}

            {/* =================================================================
                ESTADO VACÍO CUANDO SE CERRÓ EL TRIMESTRE Y FALTA SUBIR EL NUEVO EXCEL
                ================================================================= */}
            {activeTab !== 'historial' && !activeReport && (
              <div className="bg-white rounded-[28px] p-8 sm:p-12 border border-zinc-200/80 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.03)] text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-purple-50 text-[#6838a8] flex items-center justify-center mx-auto">
                  <FileSpreadsheet className="w-7 h-7" />
                </div>
                <div className="space-y-1.5 max-w-md mx-auto">
                  <h2 className="text-lg font-bold text-zinc-900">
                    Trimestre listo: {store.nextPeriod.trimestre}{' '}
                    {store.nextPeriod.anio}
                  </h2>
                  <p className="text-xs text-zinc-500">
                    El trimestre anterior fue cerrado y guardado en el{' '}
                    <strong>Historial</strong>. Sube el archivo Excel de este
                    nuevo período para visualizar los aportes, pagos y gastos.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowUploadModal(true)}
                    className="h-10 px-5 rounded-full bg-[#6838a8] hover:bg-[#572c91] text-white text-xs font-semibold inline-flex items-center gap-2 shadow-sm transition cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>
                      Subir Excel ({store.nextPeriod.trimestre}{' '}
                      {store.nextPeriod.anio})
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('historial')}
                    className="h-10 px-4 rounded-full border border-zinc-200 hover:bg-zinc-50 text-zinc-700 text-xs font-medium inline-flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <FolderArchive className="w-4 h-4 text-[#6838a8]" />
                    <span>Ver Historial</span>
                  </button>
                </div>
              </div>
            )}

            {/* =================================================================
                VISTA 1: RESUMEN GENERAL
                ================================================================= */}
            {activeTab === 'resumen' && activeReport && (
              <div className="space-y-5">
                {/* 4 Tarjetas KPI */}
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  {/* KPI 1: Tarjeta Contactless RECAUDACIÓN BCV */}
                  <div className="relative overflow-hidden rounded-[24px] p-5 bg-gradient-to-br from-[#6d28d9] via-[#5e27a8] to-[#3f187d] text-white shadow-[0_14px_34px_-12px_rgba(104,56,168,0.55)] flex flex-col justify-between">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-7 -right-7 w-28 h-28 rounded-full bg-white/10"
                    />

                    <div className="relative z-10 flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold tracking-wider uppercase text-purple-100">
                        RECAUDACIÓN BCV
                      </span>
                      <Wifi className="w-4 h-4 text-purple-100/90 rotate-90 shrink-0" />
                    </div>

                    <div className="relative z-10 mt-3">
                      <p className="text-[11px] text-purple-200/90">
                        Total Equivalente en Dólares
                      </p>
                      <p className="text-[28px] font-bold tracking-tight tabular-nums leading-tight mt-0.5">
                        {formatUsd(activeReport.ingresosPagosBs, tasaUsd)}
                      </p>
                      <p className="text-xs font-medium text-purple-100/90 mt-0.5 tabular-nums">
                        Bs.{' '}
                        {activeReport.ingresosPagosBs.toLocaleString('es-VE', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </p>
                    </div>

                    <div className="relative z-10 mt-3.5 pt-2.5 border-t border-white/15 flex items-center justify-between gap-2 text-[11px] text-purple-100/90 tabular-nums">
                      <span>
                        Tesorería:{' '}
                        <strong className="font-semibold text-white">
                          {formatUsd(activeReport.saldoRestanteBs, tasaUsd)}
                        </strong>
                      </span>
                      <span className="font-medium">
                        {activeReport.totalIntegrantes} personas
                      </span>
                    </div>
                  </div>

                  {/* KPI 2: Saldo Restante Disponible */}
                  <div className="bg-white rounded-[24px] p-5 border border-zinc-200/70 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.03)] flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-zinc-500">
                        Saldo Restante Disponible
                      </span>
                      <span className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center">
                        <Wallet className="w-4 h-4" />
                      </span>
                    </div>
                    <div className="mt-4">
                      <p className="text-2xl font-bold text-zinc-900 tracking-tight tabular-nums">
                        {formatBs(activeReport.saldoRestanteBs)}
                      </p>
                      <p className="text-xs text-zinc-400 mt-1 tabular-nums">
                        {formatUsd(activeReport.saldoRestanteBs, tasaUsd)} •{' '}
                        <span className="text-emerald-700 font-semibold">
                          {pctRestante.toFixed(1)}% disponible
                        </span>
                      </p>
                    </div>
                  </div>

                  {/* KPI 3: Total Gastos Ejecutados */}
                  <div className="bg-white rounded-[24px] p-5 border border-zinc-200/70 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.03)] flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-zinc-500">
                        Total Gastos Ejecutados
                      </span>
                      <span className="w-8 h-8 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center">
                        <TrendingDown className="w-4 h-4" />
                      </span>
                    </div>
                    <div className="mt-4">
                      <p className="text-2xl font-bold text-zinc-900 tracking-tight tabular-nums">
                        {formatBs(activeReport.totalGastosBs)}
                      </p>
                      <p className="text-xs text-zinc-400 mt-1 tabular-nums">
                        {formatUsd(activeReport.totalGastosBs, tasaUsd)} •{' '}
                        {pctEjecutado.toFixed(1)}% ejecutado (
                        {activeReport.gastos.length} rubros)
                      </p>
                    </div>
                  </div>

                  {/* KPI 4: Saldo Inicial en Caja */}
                  <div className="bg-white rounded-[24px] p-5 border border-zinc-200/70 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.03)] flex flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-zinc-500">
                        Saldo Inicial en Caja
                      </span>
                      <span className="w-8 h-8 rounded-full bg-purple-50 text-[#6838a8] flex items-center justify-center">
                        <PiggyBank className="w-4 h-4" />
                      </span>
                    </div>
                    <div className="mt-4">
                      <p className="text-2xl font-bold text-zinc-900 tracking-tight tabular-nums">
                        {formatBs(activeReport.saldoInicialBs)}
                      </p>
                      <p className="text-xs text-zinc-400 mt-1 tabular-nums">
                        {formatUsd(activeReport.saldoInicialBs, tasaUsd)} • Fondos
                        totales {formatBs(totalFondos)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Fila intermedia: Gráfico + Estado de Solvencia y Cuadre */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                  <div className="lg:col-span-2">
                    <GastosChartCard
                      gastos={activeReport.gastos}
                      pagos={activeReport.pagos}
                      tasaUsd={tasaUsd}
                      onInspectGastos={() => setActiveTab('gastos')}
                    />
                  </div>

                  {/* Estado de Solvencia y Resumen Rápido */}
                  <div className="bg-white rounded-[24px] p-5 border border-zinc-200/70 shadow-[0_2px_10px_-3px_rgba(0,0,0,0.03)] flex flex-col justify-between space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-sm font-semibold text-zinc-900">
                          Control de Solvencia
                        </h2>
                        <p className="text-[11px] text-zinc-400">
                          Aportes de integrantes del período
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('pagos')}
                        title="Ir a Pagos"
                        className="w-8 h-8 rounded-full border border-zinc-200 hover:bg-zinc-50 text-zinc-600 flex items-center justify-center transition cursor-pointer"
                      >
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="rounded-2xl bg-[#faf8fd] border border-purple-100 p-4 space-y-3">
                      <div className="flex items-end justify-between">
                        <div>
                          <p className="text-3xl font-bold text-zinc-900 tabular-nums">
                            {activeReport.solventes}
                            <span className="text-base font-normal text-zinc-400">
                              {' '}
                              / {activeReport.totalIntegrantes}
                            </span>
                          </p>
                          <p className="text-xs text-emerald-700 font-medium mt-0.5 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {pctSolvencia}% al día • {activeReport.pendientes}{' '}
                            pendientes
                          </p>
                        </div>
                      </div>

                      <div className="w-full h-2.5 rounded-full bg-zinc-200/80 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#5b21b6] to-[#9333ea]"
                          style={{ width: `${pctSolvencia}%` }}
                        />
                      </div>
                    </div>

                    {/* Mini Cuadre */}
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between text-zinc-600">
                        <span>(+) Saldo Inicial + Pagos</span>
                        <span className="font-semibold text-zinc-900 tabular-nums">
                          {formatBs(totalFondos)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-zinc-600">
                        <span>(-) Gastos Ejecutados</span>
                        <span className="font-semibold text-amber-700 tabular-nums">
                          {formatBs(activeReport.totalGastosBs)}
                        </span>
                      </div>
                      <div className="pt-2 border-t border-zinc-100 flex items-center justify-between">
                        <span className="font-semibold text-zinc-900">
                          (=) Saldo Neto en Caja
                        </span>
                        <span className="font-bold text-emerald-700 tabular-nums">
                          {formatBs(activeReport.saldoRestanteBs)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Tabla vista previa de Pagos */}
                <PagosTableCard
                  pagos={activeReport.pagos}
                  periodoLabel={activeReport.periodo}
                  tasaUsd={tasaUsd}
                  scrollMaxHeightClass="max-h-[340px]"
                  onExpandAll={() => setActiveTab('pagos')}
                />
              </div>
            )}

            {/* =================================================================
                VISTA 2: INTEGRANTES Y PAGOS
                ================================================================= */}
            {activeTab === 'pagos' && activeReport && (
              <PagosTableCard
                pagos={activeReport.pagos}
                periodoLabel={activeReport.periodo}
                tasaUsd={tasaUsd}
                scrollMaxHeightClass="max-h-[620px]"
              />
            )}

            {/* =================================================================
                VISTA 3: RELACIÓN DE GASTOS Y CUADRE DE CAJA
                ================================================================= */}
            {activeTab === 'gastos' && activeReport && (
              <GastosTableCard report={activeReport} tasaUsd={tasaUsd} />
            )}
          </div>
        </div>
      </div>

      {/* Modal para subir/actualizar archivo Excel */}
      <ExcelUploadModal
        isOpen={showUploadModal}
        defaultPeriod={defaultUploadPeriod}
        onClose={() => setShowUploadModal(false)}
        onUploaded={(nextStore) => {
          setStore(nextStore);
          setViewingHistoryId(null);
          router.refresh();
        }}
      />

      {/* Modal para Terminar Trimestre y pedir el Excel siguiente */}
      <CloseTrimesterModal
        isOpen={showCloseModal}
        currentReport={store.currentReport}
        tasaUsd={tasaUsd}
        onClose={() => setShowCloseModal(false)}
        onStoreUpdated={(nextStore) => {
          setStore(nextStore);
          setViewingHistoryId(null);
          router.refresh();
        }}
      />
    </div>
  );
}
