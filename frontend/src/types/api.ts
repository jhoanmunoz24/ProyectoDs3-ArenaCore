export type MicroserviceKey = 'identity' | 'courts' | 'equipment' | 'billing';

export interface ApiTraceEntry {
  id: string;
  timestamp: string;
  service: MicroserviceKey;
  method: string;
  url: string;
  status: number | 'NET_ERR';
  durationMs: number;
  idempotencyKey?: string;
  requestPayload?: unknown;
  responsePayload?: unknown;
}

export interface ServiceHealth {
  key: MicroserviceKey;
  name: string;
  port: number;
  status: 'UP' | 'DOWN' | 'CHECKING';
  detail?: string;
}

// ================= IDENTITY =================
export interface UserResponse {
  id: string;
  nombreCompleto: string;
  email: string;
  telefono: string | null;
  activo: boolean;
  roles: string[];
  creadoEn: string;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: UserResponse;
}

export interface RoleResponse {
  id: string;
  nombre: string;
  descripcion: string;
}

export interface AutorizacionResponse {
  id: string;
  tipo: string;
  referenciaExternaId: string;
  solicitadoPorId: string;
  aprobadoPorId: string | null;
  motivo: string;
  estado: 'PENDIENTE' | 'APROBADA' | 'RECHAZADA';
  observacionResolucion: string | null;
  creadoEn: string;
  resueltoEn: string | null;
}

// ================= COURTS =================
export interface SedeResponse {
  id: string;
  nombre: string;
  direccion: string;
  telefono: string | null;
  horaApertura: string;
  horaCierre: string;
  zonaHoraria: string;
  activo: boolean;
}

export interface CanchaResponse {
  id: string;
  sedeId: string;
  nombre: string;
  tipo: 'FUTBOL_5' | 'FUTBOL_7' | 'FUTBOL_8' | 'FUTBOL_11';
  capacidadJugadores: number;
  superficie: string;
  tieneIluminacion: boolean;
  estadoOperativo: 'HABILITADA' | 'MANTENIMIENTO' | 'INACTIVA';
}

export interface BloqueDisponibilidadResponse {
  hora: number;
  franja: 'DIURNA' | 'NOCTURNA';
  estado: 'DISPONIBLE' | 'RESERVADA' | 'OCUPADA' | 'MANTENIMIENTO';
}

export interface CanchaDisponibilidadResponse {
  canchaId: string;
  canchaNombre: string;
  tipoCancha: string;
  estadoOperativo: string;
  bloques: BloqueDisponibilidadResponse[];
}

export interface DisponibilidadDiaResponse {
  fecha: string;
  canchas: CanchaDisponibilidadResponse[];
}

export interface ReservaResponse {
  id: string;
  codigoReserva: string;
  canchaId: string;
  nombreCapitan: string;
  telefonoCapitan: string;
  nombreEquipo: string | null;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  duracionHoras: number;
  estado: 'CONFIRMADA' | 'CHECK_IN_REALIZADO' | 'CANCELADA' | 'EXPIRADA';
  abonoCop: number;
  cargoAdministrativoPorcentaje: number | null;
  creadoEn: string;
}

export interface SesionJuegoResponse {
  id: string;
  reservaId: string | null;
  canchaId: string;
  canchaNombre: string;
  tipoCancha: string;
  nombreCapitan: string;
  telefonoCapitan: string;
  nombreEquipo: string | null;
  fecha: string;
  horaEntrada: string;
  horaSalidaProgramada: string;
  horaSalidaReal: string | null;
  duracionHorasReservadas: number;
  liquidacionId: string | null;
  estado: 'ACTIVA' | 'LIQUIDACION_SOLICITADA' | 'CERRADA' | 'ANULADA';
  minutosTranscurridos: number;
}

// ================= EQUIPMENT =================
export interface ImplementoResponse {
  id: string;
  categoriaId: string;
  categoriaCodigo: string;
  codigo: string;
  nombre: string;
  stockTotal: number;
  stockDisponible: number;
  stockMantenimiento: number;
  codigoTarifa: string;
  activo: boolean;
}

export interface MovimientoInventarioResponse {
  id: string;
  implementoId: string;
  prestamoId: string | null;
  tipoMovimiento: string;
  cantidad: number;
  stockAnterior: number;
  stockNuevo: number;
  usuarioId: string;
  observacion: string;
  creadoEn: string;
}

export interface DetallePrestamoResponse {
  id: string;
  implementoId: string;
  implementoNombre: string;
  codigoTarifa: string;
  cantidadEntregada: number;
  cantidadDevuelta: number;
  cantidadDanada: number;
  cantidadPerdida: number;
  estadoRetorno: 'PENDIENTE' | 'BUENO' | 'DANADO' | 'PERDIDO';
  observacionNovedad: string | null;
}

export interface PrestamoResponse {
  id: string;
  sesionJuegoId: string;
  operadorId: string;
  estado: 'ACTIVO' | 'DEVUELTO' | 'DEVUELTO_CON_NOVEDAD';
  observaciones: string | null;
  fechaPrestamo: string;
  fechaDevolucion: string | null;
  detalles: DetallePrestamoResponse[];
}

// ================= BILLING =================
export interface TarifaCanchaResponse {
  id: string;
  tipoCancha: string;
  franja: string;
  valorHoraCop: number;
  vigenteDesde: string;
  activa: boolean;
}

export interface TarifaImplementoResponse {
  id: string;
  codigoTarifa: string;
  nombreReferencia: string;
  valorAlquilerCop: number;
  valorReposicionCop: number;
  vigenteDesde: string;
  activa: boolean;
}

export interface TarifasVigentesResponse {
  canchas: TarifaCanchaResponse[];
  implementos: TarifaImplementoResponse[];
}

export interface DetalleLiquidacionResponse {
  id: string;
  concepto: string;
  descripcion: string;
  cantidad: number;
  valorUnitarioSnapshotCop: number;
  subtotalCop: number;
}

export interface LiquidacionResponse {
  id: string;
  sesionJuegoId: string;
  canchaNombre: string;
  tipoCancha: string;
  abonoPrevioCop: number;
  subtotalCanchaCop: number;
  subtotalImplementosCop: number;
  subtotalPenalidadesCop: number;
  totalCop: number;
  saldoPendienteCop: number;
  estado: 'PENDIENTE' | 'PAGADA' | 'CANCELADA' | 'GRATUITA';
  creadoEn: string;
  detalles: DetalleLiquidacionResponse[];
}

export interface CajaResponse {
  id: string;
  codigo: string;
  nombre: string;
  tipo: string;
  activa: boolean;
}

export interface MovimientoCajaResponse {
  id: string;
  pagoId: string;
  tipo: string;
  metodoPago: string;
  montoCop: number;
  descripcion: string;
  creadoEn: string;
}

export interface SesionCajaResponse {
  id: string;
  cajaId: string;
  operadorId: string;
  saldoInicialCop: number;
  totalEfectivoCop: number;
  totalTransferenciaCop: number;
  totalDatafonoCop: number;
  saldoCierreDeclaradoCop: number | null;
  diferenciaArqueoCop: number | null;
  estado: 'ABIERTA' | 'CERRADA';
  abiertaEn: string;
  cerradaEn: string | null;
  movimientos: MovimientoCajaResponse[];
}

export interface PagoResueltoResponse {
  pagoId: string;
  liquidacionId: string;
  estadoLiquidacion: string;
  estadoPago: string;
  metodoPago: string;
  montoPagadoCop: number;
  comprobanteId: string;
  numeroComprobante: string;
  emitidoEn: string;
}

export interface ComprobanteResponse {
  id: string;
  numeroComprobante: string;
  pagoId: string;
  liquidacionId: string;
  totalPagadoCop: number;
  detalleJson: string;
  emitidoEn: string;
}
