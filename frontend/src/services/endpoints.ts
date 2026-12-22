import { apiRequest, newIdempotencyKey } from './apiClient';
import {
  AuthResponse,
  AutorizacionResponse,
  CajaResponse,
  CanchaResponse,
  ComprobanteResponse,
  DisponibilidadDiaResponse,
  ImplementoResponse,
  LiquidacionResponse,
  MicroserviceKey,
  MovimientoInventarioResponse,
  PagoResueltoResponse,
  PrestamoResponse,
  ReservaResponse,
  RoleResponse,
  SedeResponse,
  ServiceHealth,
  SesionCajaResponse,
  SesionJuegoResponse,
  TarifasVigentesResponse,
  UserResponse,
} from '../types/api';

// ================= HEALTH =================
export async function checkAllServicesHealth(): Promise<ServiceHealth[]> {
  const defs: Array<{ key: MicroserviceKey; name: string; port: number }> = [
    { key: 'identity', name: 'Identity Service', port: 8081 },
    { key: 'courts', name: 'Courts Service', port: 8080 },
    { key: 'equipment', name: 'Equipment Service', port: 8082 },
    { key: 'billing', name: 'Billing Service', port: 8083 },
  ];

  return Promise.all(
    defs.map(async (d) => {
      try {
        const res = await apiRequest<{ status?: string }>(d.key, '/actuator/health', {
          skipAuth: true,
          silentTrace: true,
        });
        return {
          key: d.key,
          name: d.name,
          port: d.port,
          status: res?.status === 'UP' ? 'UP' : 'DOWN',
        } satisfies ServiceHealth;
      } catch {
        return {
          key: d.key,
          name: d.name,
          port: d.port,
          status: 'DOWN',
        } satisfies ServiceHealth;
      }
    }),
  );
}

// ================= IDENTITY =================
export function login(email: string, password: string): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('identity', '/api/auth/login', {
    method: 'POST',
    body: { email, password },
    skipAuth: true,
  });
}

export function registerClient(payload: {
  nombreCompleto: string;
  email: string;
  telefono: string;
  password: string;
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('identity', '/api/auth/register', {
    method: 'POST',
    body: payload,
    skipAuth: true,
  });
}

export function fetchJwks(): Promise<unknown> {
  return apiRequest('identity', '/.well-known/jwks.json', { skipAuth: true });
}

export function fetchUsers(): Promise<UserResponse[]> {
  return apiRequest<UserResponse[]>('identity', '/api/users');
}

export function createUser(payload: {
  nombreCompleto: string;
  email: string;
  telefono?: string;
  password: string;
  roles: string[];
}): Promise<UserResponse> {
  return apiRequest<UserResponse>('identity', '/api/users', { method: 'POST', body: payload });
}

export function updateUserStatus(userId: string, activo: boolean): Promise<UserResponse> {
  return apiRequest<UserResponse>('identity', `/api/users/${userId}/estado`, {
    method: 'PATCH',
    body: { activo },
  });
}

export function fetchRoles(): Promise<RoleResponse[]> {
  return apiRequest<RoleResponse[]>('identity', '/api/roles');
}

export function assignUserRoles(userId: string, roles: string[]): Promise<UserResponse> {
  return apiRequest<UserResponse>('identity', `/api/users/${userId}/roles`, {
    method: 'PUT',
    body: { roles },
  });
}

export function fetchAutorizaciones(estado?: string): Promise<AutorizacionResponse[]> {
  const qs = estado ? `?estado=${encodeURIComponent(estado)}` : '';
  return apiRequest<AutorizacionResponse[]>('identity', `/api/autorizaciones${qs}`);
}

export function createAutorizacion(payload: {
  tipo: string;
  referenciaExternaId: string;
  motivo: string;
}): Promise<AutorizacionResponse> {
  return apiRequest<AutorizacionResponse>('identity', '/api/autorizaciones', {
    method: 'POST',
    body: payload,
  });
}

export function resolveAutorizacion(
  id: string,
  aprobar: boolean,
  observacionResolucion: string,
): Promise<AutorizacionResponse> {
  const action = aprobar ? 'aprobar' : 'rechazar';
  return apiRequest<AutorizacionResponse>('identity', `/api/autorizaciones/${id}/${action}`, {
    method: 'POST',
    body: { observacionResolucion },
  });
}

// ================= COURTS =================
export function fetchSedes(): Promise<SedeResponse[]> {
  return apiRequest<SedeResponse[]>('courts', '/api/v1/sedes');
}

export function createSede(payload: { nombre: string; direccion: string; telefono?: string }): Promise<SedeResponse> {
  return apiRequest<SedeResponse>('courts', '/api/v1/sedes', { method: 'POST', body: payload });
}

export function fetchCanchas(): Promise<CanchaResponse[]> {
  return apiRequest<CanchaResponse[]>('courts', '/api/v1/canchas');
}

export function createCancha(payload: {
  sedeId: string;
  nombre: string;
  tipo: string;
  capacidadJugadores: number;
  superficie?: string;
  tieneIluminacion?: boolean;
}): Promise<CanchaResponse> {
  return apiRequest<CanchaResponse>('courts', '/api/v1/canchas', { method: 'POST', body: payload });
}

export function updateCanchaEstado(id: string, estadoOperativo: string): Promise<CanchaResponse> {
  return apiRequest<CanchaResponse>('courts', `/api/v1/canchas/${id}/estado`, {
    method: 'PATCH',
    body: { estadoOperativo },
  });
}

export function programarMantenimiento(
  canchaId: string,
  payload: { fecha: string; horaInicio: string; horaFin: string; motivo: string },
): Promise<unknown> {
  return apiRequest('courts', `/api/v1/canchas/${canchaId}/mantenimientos`, {
    method: 'POST',
    body: payload,
  });
}

export function fetchDisponibilidad(fecha: string): Promise<DisponibilidadDiaResponse> {
  return apiRequest<DisponibilidadDiaResponse>('courts', `/api/v1/disponibilidad?fecha=${encodeURIComponent(fecha)}`);
}

export function fetchReservas(fecha?: string): Promise<ReservaResponse[]> {
  const qs = fecha ? `?fecha=${encodeURIComponent(fecha)}` : '';
  return apiRequest<ReservaResponse[]>('courts', `/api/v1/reservas${qs}`);
}

export function createReserva(
  payload: {
    canchaId: string;
    nombreCapitan: string;
    telefonoCapitan: string;
    nombreEquipo?: string;
    fecha: string;
    horaInicio: string;
    duracionHoras: number;
    abonoCop: number;
  },
  customIdempotencyKey?: string,
): Promise<ReservaResponse> {
  return apiRequest<ReservaResponse>('courts', '/api/v1/reservas', {
    method: 'POST',
    body: payload,
    idempotencyKey: customIdempotencyKey || newIdempotencyKey('res'),
  });
}

export function cancelReserva(
  id: string,
  motivo: string,
  autorizacionExcepcionalId?: string,
): Promise<ReservaResponse> {
  return apiRequest<ReservaResponse>('courts', `/api/v1/reservas/${id}/cancelar`, {
    method: 'POST',
    body: {
      motivo,
      autorizacionExcepcionalId: autorizacionExcepcionalId?.trim() ? autorizacionExcepcionalId.trim() : null,
    },
  });
}

export function checkInSesion(payload: {
  reservaId?: string;
  canchaId?: string;
  nombreCapitan?: string;
  telefonoCapitan?: string;
  nombreEquipo?: string;
  fecha?: string;
  horaInicio?: string;
  duracionHoras?: number;
}): Promise<SesionJuegoResponse> {
  return apiRequest<SesionJuegoResponse>('courts', '/api/v1/sesiones-juego/checkin', {
    method: 'POST',
    body: payload,
    idempotencyKey: newIdempotencyKey('chk'),
  });
}

export function fetchSesiones(activas = false): Promise<SesionJuegoResponse[]> {
  return apiRequest<SesionJuegoResponse[]>('courts', `/api/v1/sesiones-juego?activas=${activas}`);
}

export function solicitarLiquidacion(sesionId: string): Promise<LiquidacionResponse> {
  return apiRequest<LiquidacionResponse>('courts', `/api/v1/sesiones-juego/${sesionId}/solicitar-liquidacion`, {
    method: 'POST',
    idempotencyKey: newIdempotencyKey('liq'),
  });
}

export function cerrarSesionJuego(sesionId: string): Promise<SesionJuegoResponse> {
  return apiRequest<SesionJuegoResponse>('courts', `/api/v1/sesiones-juego/${sesionId}/cerrar`, {
    method: 'POST',
  });
}

// ================= EQUIPMENT =================
export function fetchImplementos(soloDisponibles = false): Promise<ImplementoResponse[]> {
  const path = soloDisponibles ? '/api/v1/implementos/disponibles' : '/api/v1/implementos';
  return apiRequest<ImplementoResponse[]>('equipment', path);
}

export function createImplemento(payload: {
  categoriaCodigo: string;
  codigo: string;
  nombre: string;
  stockInicial: number;
  codigoTarifa: string;
}): Promise<ImplementoResponse> {
  return apiRequest<ImplementoResponse>('equipment', '/api/v1/implementos', {
    method: 'POST',
    body: payload,
  });
}

export function ajustarStockImplemento(
  implementoId: string,
  payload: { tipoMovimiento: string; cantidad: number; observacion: string },
): Promise<ImplementoResponse> {
  return apiRequest<ImplementoResponse>('equipment', `/api/v1/inventario/${implementoId}/ajustar`, {
    method: 'POST',
    body: payload,
  });
}

export function fetchKardexImplemento(implementoId: string): Promise<MovimientoInventarioResponse[]> {
  return apiRequest<MovimientoInventarioResponse[]>('equipment', `/api/v1/inventario/${implementoId}/kardex`);
}

export function fetchPrestamosPorSesion(sesionId: string): Promise<PrestamoResponse[]> {
  return apiRequest<PrestamoResponse[]>('equipment', `/api/v1/prestamos/sesion/${sesionId}`);
}

export function crearPrestamo(payload: {
  sesionJuegoId: string;
  observaciones?: string;
  items: Array<{ implementoId: string; cantidad: number }>;
}): Promise<PrestamoResponse> {
  return apiRequest<PrestamoResponse>('equipment', '/api/v1/prestamos', {
    method: 'POST',
    body: payload,
    idempotencyKey: newIdempotencyKey('pre'),
  });
}

export function devolverPrestamo(
  prestamoId: string,
  items: Array<{
    detallePrestamoId: string;
    cantidadDevueltaBuena: number;
    cantidadDanada: number;
    cantidadPerdida: number;
    observacionNovedad?: string;
  }>,
): Promise<PrestamoResponse> {
  return apiRequest<PrestamoResponse>('equipment', `/api/v1/prestamos/${prestamoId}/devolver`, {
    method: 'POST',
    body: { items },
  });
}

// ================= BILLING =================
export function fetchTarifasVigentes(): Promise<TarifasVigentesResponse> {
  return apiRequest<TarifasVigentesResponse>('billing', '/api/billing/tarifas/vigentes');
}

export function actualizarTarifasVigentes(payload: {
  canchas?: Array<{ tipoCancha: string; franja: string; valorHoraCop: number }>;
  implementos?: Array<{
    codigoTarifa: string;
    nombreReferencia: string;
    valorAlquilerCop: number;
    valorReposicionCop: number;
  }>;
}): Promise<TarifasVigentesResponse> {
  return apiRequest<TarifasVigentesResponse>('billing', '/api/billing/tarifas/vigentes', {
    method: 'PUT',
    body: payload,
  });
}

export function fetchCajas(): Promise<CajaResponse[]> {
  return apiRequest<CajaResponse[]>('billing', '/api/billing/cajas');
}

export function abrirSesionCaja(saldoInicialCop: number, cajaId?: string): Promise<SesionCajaResponse> {
  return apiRequest<SesionCajaResponse>('billing', '/api/billing/cajas/sesiones', {
    method: 'POST',
    body: { cajaId: cajaId || null, saldoInicialCop },
    idempotencyKey: newIdempotencyKey('caja'),
  });
}

export function consultarArqueoCaja(sesionCajaId: string): Promise<SesionCajaResponse> {
  return apiRequest<SesionCajaResponse>('billing', `/api/billing/cajas/sesiones/${sesionCajaId}`);
}

export function cerrarSesionCaja(sesionCajaId: string, saldoCierreDeclaradoCop: number): Promise<SesionCajaResponse> {
  return apiRequest<SesionCajaResponse>('billing', `/api/billing/cajas/sesiones/${sesionCajaId}/cerrar`, {
    method: 'POST',
    body: { saldoCierreDeclaradoCop },
  });
}

export function fetchLiquidacion(id: string): Promise<LiquidacionResponse> {
  return apiRequest<LiquidacionResponse>('billing', `/api/billing/liquidaciones/${id}`);
}

export function fetchLiquidacionPorSesion(sesionJuegoId: string): Promise<LiquidacionResponse> {
  return apiRequest<LiquidacionResponse>('billing', `/api/billing/liquidaciones/sesion/${sesionJuegoId}`);
}

export function resolverPago(
  targetId: string,
  payload: {
    sesionCajaId?: string;
    metodoPago: 'EFECTIVO' | 'TRANSFERENCIA' | 'DATAFONO';
    referenciaTransaccion?: string;
    montoCop: number;
  },
): Promise<PagoResueltoResponse> {
  return apiRequest<PagoResueltoResponse>('billing', `/api/billing/pagos/${targetId}/resolver`, {
    method: 'POST',
    body: payload,
    idempotencyKey: newIdempotencyKey('pago'),
  });
}

export function fetchComprobantePorLiquidacion(liquidacionId: string): Promise<ComprobanteResponse> {
  return apiRequest<ComprobanteResponse>('billing', `/api/billing/comprobantes/liquidacion/${liquidacionId}`);
}
