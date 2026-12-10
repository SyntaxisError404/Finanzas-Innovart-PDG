export type EstadoPago = 'Pagado' | 'Pendiente';

export type TrimestreNombre =
  | 'Enero - Abril'
  | 'Abril - Julio'
  | 'Septiembre - Diciembre';

export interface PeriodoTrimestre {
  trimestre: TrimestreNombre;
  anio: number;
}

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

export interface OtroIngreso {
  id: string;
  numero: number;
  descripcion: string;
  montoBs: number;
}

export interface CuentaDivisaResumen {
  titulo: string;
  montoInicialUsd: number;
  gastosUsd: number;
  saldoNetoUsd: number;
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
  trimestre: TrimestreNombre;
  anio: number;
  fechaCarga: string;
  cargadoPor: string;
  fechaCierre?: string | null;
  cerradoPor?: string | null;
  saldoInicialBs: number;
  ingresosPagosBs: number;
  totalGastosBs: number;
  saldoRestanteBs: number;
  totalIntegrantes: number;
  solventes: number;
  pendientes: number;
  pagos: PagoIntegrante[];
  otrosIngresos?: OtroIngreso[];
  cuentasDivisa?: CuentaDivisaResumen[];
  gastos: GastoOperativo[];
}

export interface FinanzasStore {
  currentReport: ReporteFinanciero | null;
  nextPeriod: PeriodoTrimestre;
  history: ReporteFinanciero[];
}
