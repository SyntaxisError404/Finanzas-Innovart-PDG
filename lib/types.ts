export type EstadoPago = 'Pagado' | 'Pendiente';

export interface PagoIntegrante {
  id: string;
  numero: number;
  cedula: string;
  nombre: string;
  apellido: string;
  correo: string;
  montoBs: number;
  estado: EstadoPago;
  fechaPago: string | null;
  tasaReferencia?: number | null;
  divisaReferencia?: 'USD' | 'EUR' | null;
  calificacion: number | null;
}

export interface GastoOperativo {
  id: string;
  numero: number;
  concepto: string;
  montoBs: number;
  porcentaje: number;
  fechaGasto: string | null;
}

export interface ReporteFinanciero {
  id: string;
  nombreArchivo: string;
  titulo: string;
  subtitulo: string;
  periodo: string;
  fechaCarga: string;
  cargadoPor: string;
  saldoInicialBs: number;
  ingresosPagosBs: number;
  totalGastosBs: number;
  saldoRestanteBs: number;
  totalIntegrantes: number;
  solventes: number;
  pendientes: number;
  pagos: PagoIntegrante[];
  gastos: GastoOperativo[];
}

export interface FinanzasStore {
  activeReportId: string;
  reports: ReporteFinanciero[];
}
