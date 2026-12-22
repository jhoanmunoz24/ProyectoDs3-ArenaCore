import React, { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, PlayCircle, RefreshCw, ShieldAlert, XCircle } from 'lucide-react';
import {
  CanchaDisponibilidadResponse,
  DisponibilidadDiaResponse,
  ReservaResponse,
} from '../types/api';
import {
  cancelReserva,
  checkInSesion,
  createReserva,
  fetchDisponibilidad,
  fetchReservas,
} from '../services/endpoints';
import { ApiError, newIdempotencyKey } from '../services/apiClient';
import { formatCop, todayBogota } from '../utils/format';

interface Props {
  isOperatorOrAdmin: boolean;
  onGoToPartidos: (sesionId?: string) => void;
}

export const AgendaReservasView: React.FC<Props> = ({ isOperatorOrAdmin, onGoToPartidos }) => {
  const [fecha, setFecha] = useState(todayBogota());
  const [disponibilidad, setDisponibilidad] = useState<DisponibilidadDiaResponse | null>(null);
  const [reservas, setReservas] = useState<ReservaResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  // Modal reserva / walk-in
  const [selectedSlot, setSelectedSlot] = useState<{
    cancha: CanchaDisponibilidadResponse;
    hora: number;
    mode: 'reserva' | 'walkin';
  } | null>(null);
  const [nombreCapitan, setNombreCapitan] = useState('Carlos Valderrama');
  const [telefonoCapitan, setTelefonoCapitan] = useState('3001112233');
  const [nombreEquipo, setNombreEquipo] = useState('Los Pibes FC');
  const [duracionHoras, setDuracionHoras] = useState(1);
  const [abonoCop, setAbonoCop] = useState(0);
  const [customIdemKey, setCustomIdemKey] = useState('');

  async function loadAll() {
    setLoading(true);
    try {
      const [disp, res] = await Promise.all([fetchDisponibilidad(fecha), fetchReservas(fecha)]);
      setDisponibilidad(disp);
      setReservas(res);
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof ApiError ? err.message : 'Error cargando agenda' });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadAll();
  }, [fecha]);

  function openSlotModal(cancha: CanchaDisponibilidadResponse, hora: number, mode: 'reserva' | 'walkin') {
    setSelectedSlot({ cancha, hora, mode });
    setDuracionHoras(1);
    setAbonoCop(0);
    setCustomIdemKey(newIdempotencyKey('res'));
  }

  async function handleConfirmSlot(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedSlot) return;
    setFeedback(null);
    const horaStr = `${String(selectedSlot.hora).padStart(2, '0')}:00:00`;

    try {
      if (selectedSlot.mode === 'reserva') {
        const created = await createReserva(
          {
            canchaId: selectedSlot.cancha.canchaId,
            nombreCapitan,
            telefonoCapitan,
            nombreEquipo,
            fecha,
            horaInicio: horaStr,
            duracionHoras,
            abonoCop,
          },
          customIdemKey.trim() || undefined,
        );
        setFeedback({
          type: 'success',
          text: `Reserva ${created.codigoReserva} confirmada en ${selectedSlot.cancha.canchaNombre} (${created.horaInicio} - ${created.horaFin}).`,
        });
      } else {
        const sesion = await checkInSesion({
          canchaId: selectedSlot.cancha.canchaId,
          nombreCapitan,
          telefonoCapitan,
          nombreEquipo,
          fecha,
          horaInicio: horaStr,
          duracionHoras,
        });
        setFeedback({
          type: 'success',
          text: `Check-in directo iniciado en ${sesion.canchaNombre}. Sesión ACTIVA: ${sesion.id}`,
        });
        setSelectedSlot(null);
        await loadAll();
        onGoToPartidos(sesion.id);
        return;
      }
      setSelectedSlot(null);
      await loadAll();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof ApiError ? `HTTP ${err.status}: ${err.message}` : 'Error procesando solicitud',
      });
    }
  }

  async function handleOverbookingTest(cancha: CanchaDisponibilidadResponse, hora: number) {
    setFeedback(null);
    try {
      await createReserva({
        canchaId: cancha.canchaId,
        nombreCapitan: 'Prueba Overbooking',
        telefonoCapitan: '3000000000',
        nombreEquipo: 'Test Colision',
        fecha,
        horaInicio: `${String(hora).padStart(2, '0')}:00:00`,
        duracionHoras: 1,
        abonoCop: 0,
      });
      await loadAll();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setFeedback({
          type: 'info',
          text: `Prevención de Overbooking verificada (HTTP 409 Conflict): ${err.message}`,
        });
      } else {
        setFeedback({ type: 'error', text: err instanceof ApiError ? err.message : 'Error' });
      }
    }
  }

  async function handleCheckInReserva(reserva: ReservaResponse) {
    setFeedback(null);
    try {
      const sesion = await checkInSesion({ reservaId: reserva.id });
      setFeedback({
        type: 'success',
        text: `Check-in exitoso para ${reserva.codigoReserva}. Sesión ACTIVA creada (${sesion.id}).`,
      });
      await loadAll();
      onGoToPartidos(sesion.id);
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof ApiError ? err.message : 'Error haciendo check-in' });
    }
  }

  async function handleCancelarReserva(reserva: ReservaResponse) {
    const motivo = window.prompt(`Motivo de cancelación para ${reserva.codigoReserva}:`, 'Equipo canceló asistencia');
    if (!motivo) return;
    const authId = window.prompt('UUID de autorización excepcional (opcional, deja vacío si no aplica):', '') || undefined;
    try {
      const res = await cancelReserva(reserva.id, motivo, authId);
      setFeedback({
        type: 'info',
        text: `Reserva ${res.codigoReserva} cancelada. Cargo administrativo: ${res.cargoAdministrativoPorcentaje ?? 0}%`,
      });
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'error', text: err instanceof ApiError ? err.message : 'Error cancelando reserva' });
    }
  }

  return (
    <div>
      {feedback && (
        <div className={`alert alert-${feedback.type}`}>
          <span>{feedback.text}</span>
          <button type="button" className="btn btn-sm btn-outline" onClick={() => setFeedback(null)}>Cerrar</button>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Calendar size={18} color="#059669" /> Agenda Horaria de Canchas (Courts Service :8080)
          </h2>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div className="field" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <label>Fecha:</label>
              <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} />
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => void loadAll()} disabled={loading}>
              <RefreshCw size={14} /> {loading ? 'Cargando...' : 'Actualizar'}
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 14, fontSize: 12 }}>
          <span className="badge badge-green">DISPONIBLE (Clic para reservar)</span>
          <span className="badge badge-amber">RESERVADA (Clic para probar 409 Overbooking)</span>
          <span className="badge badge-red">OCUPADA (Partido en curso)</span>
          <span className="badge badge-slate">MANTENIMIENTO</span>
          <span style={{ color: '#64748b', marginLeft: 'auto' }}>
            Diurna: 07:00–17:59 · Nocturna: 18:00–22:59 (America/Bogota)
          </span>
        </div>

        {disponibilidad?.canchas.map((cancha) => (
          <div
            key={cancha.canchaId}
            style={{
              border: '1px solid #e2e8f0',
              borderRadius: 10,
              padding: 12,
              marginBottom: 12,
              background: '#f8fafc',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <div>
                <strong style={{ fontSize: 14.5 }}>{cancha.canchaNombre}</strong>{' '}
                <span className="badge badge-blue">{cancha.tipoCancha}</span>{' '}
                <span className={`badge ${cancha.estadoOperativo === 'HABILITADA' ? 'badge-green' : 'badge-red'}`}>
                  {cancha.estadoOperativo}
                </span>
              </div>
              <span className="mono" style={{ fontSize: 11, color: '#64748b' }}>{cancha.canchaId}</span>
            </div>

            <div className="slot-grid">
              {cancha.bloques.map((b) => (
                <button
                  key={b.hora}
                  type="button"
                  className={`slot-btn ${b.estado}`}
                  onClick={() => {
                    if (b.estado === 'DISPONIBLE') {
                      openSlotModal(cancha, b.hora, 'reserva');
                    } else if (b.estado === 'RESERVADA' || b.estado === 'OCUPADA') {
                      void handleOverbookingTest(cancha, b.hora);
                    }
                  }}
                  title={
                    b.estado === 'DISPONIBLE'
                      ? 'Clic para reservar o hacer check-in directo'
                      : b.estado === 'MANTENIMIENTO'
                        ? 'En mantenimiento'
                        : 'Clic para probar rechazo 409 Conflict (Anti-Overbooking)'
                  }
                >
                  <strong className="tabular">{String(b.hora).padStart(2, '0')}:00</strong>
                  <span style={{ fontSize: 10 }}>{b.franja}</span>
                  <span style={{ fontSize: 10, fontWeight: 700 }}>{b.estado}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Reservas del {fecha}</h2>
          <span className="badge badge-slate">{reservas.length} registros</span>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Capitán / Equipo</th>
                <th>Horario</th>
                <th>Abono</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {reservas.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: '#64748b', padding: 20 }}>
                    No hay reservas registradas para esta fecha. Haz clic en cualquier franja verde arriba para crear una.
                  </td>
                </tr>
              ) : (
                reservas.map((r) => (
                  <tr key={r.id}>
                    <td className="mono" style={{ fontWeight: 700 }}>{r.codigoReserva}</td>
                    <td>
                      <div><strong>{r.nombreCapitan}</strong> · {r.telefonoCapitan}</div>
                      <div style={{ fontSize: 12, color: '#64748b' }}>{r.nombreEquipo || 'Sin nombre de equipo'}</div>
                    </td>
                    <td className="tabular">{r.horaInicio.slice(0, 5)} – {r.horaFin.slice(0, 5)} ({r.duracionHoras}h)</td>
                    <td className="tabular">{formatCop(r.abonoCop)}</td>
                    <td>
                      <span
                        className={`badge ${
                          r.estado === 'CONFIRMADA'
                            ? 'badge-amber'
                            : r.estado === 'CHECK_IN_REALIZADO'
                              ? 'badge-green'
                              : 'badge-red'
                        }`}
                      >
                        {r.estado}
                      </span>
                      {r.cargoAdministrativoPorcentaje !== null && r.cargoAdministrativoPorcentaje > 0 && (
                        <div style={{ fontSize: 11, color: '#991b1b' }}>
                          Penalidad: {r.cargoAdministrativoPorcentaje}%
                        </div>
                      )}
                    </td>
                    <td>
                      {r.estado === 'CONFIRMADA' ? (
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {isOperatorOrAdmin && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => void handleCheckInReserva(r)}
                            >
                              <PlayCircle size={13} /> Check-in (Iniciar Partido)
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => void handleCancelarReserva(r)}
                          >
                            <XCircle size={13} /> Cancelar
                          </button>
                        </div>
                      ) : (
                        <span style={{ fontSize: 12, color: '#64748b' }}>Sin acciones</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedSlot && (
        <div className="modal-backdrop" onClick={() => setSelectedSlot(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="card-header" style={{ marginBottom: 10 }}>
              <h3 style={{ margin: 0 }}>
                {selectedSlot.cancha.canchaNombre} — {String(selectedSlot.hora).padStart(2, '0')}:00
              </h3>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => setSelectedSlot(null)}>Cerrar</button>
            </div>

            {isOperatorOrAdmin && (
              <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${selectedSlot.mode === 'reserva' ? 'btn-dark' : 'btn-outline'}`}
                  style={{ flex: 1 }}
                  onClick={() => setSelectedSlot({ ...selectedSlot, mode: 'reserva' })}
                >
                  <CheckCircle2 size={14} /> Crear Reserva
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${selectedSlot.mode === 'walkin' ? 'btn-dark' : 'btn-outline'}`}
                  style={{ flex: 1 }}
                  onClick={() => setSelectedSlot({ ...selectedSlot, mode: 'walkin' })}
                >
                  <PlayCircle size={14} /> Ingreso Directo (Check-in)
                </button>
              </div>
            )}

            <form onSubmit={handleConfirmSlot}>
              <div className="form-row">
                <div className="field">
                  <label>Capitán / Responsable</label>
                  <input required value={nombreCapitan} onChange={(e) => setNombreCapitan(e.target.value)} />
                </div>
                <div className="field">
                  <label>Teléfono</label>
                  <input required value={telefonoCapitan} onChange={(e) => setTelefonoCapitan(e.target.value)} />
                </div>
              </div>

              <div className="form-row">
                <div className="field">
                  <label>Nombre del Equipo</label>
                  <input value={nombreEquipo} onChange={(e) => setNombreEquipo(e.target.value)} />
                </div>
                <div className="field">
                  <label>Duración (horas continuas)</label>
                  <select value={duracionHoras} onChange={(e) => setDuracionHoras(Number(e.target.value))}>
                    {[1, 2, 3, 4].map((h) => (
                      <option key={h} value={h}>{h} hora{h > 1 ? 's' : ''}</option>
                    ))}
                  </select>
                </div>
              </div>

              {selectedSlot.mode === 'reserva' && (
                <div className="form-row">
                  <div className="field">
                    <label>Abono previo (COP)</label>
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      value={abonoCop}
                      onChange={(e) => setAbonoCop(Number(e.target.value))}
                    />
                  </div>
                  <div className="field">
                    <label>Idempotency-Key (editable para probar reintento)</label>
                    <input
                      className="mono"
                      value={customIdemKey}
                      onChange={(e) => setCustomIdemKey(e.target.value)}
                    />
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 12 }}>
                <button type="button" className="btn btn-outline" onClick={() => setSelectedSlot(null)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  {selectedSlot.mode === 'reserva' ? 'Confirmar Reserva' : 'Iniciar Partido Ahora'}
                </button>
              </div>
            </form>

            <div className="alert alert-info" style={{ marginTop: 12, marginBottom: 0, fontSize: 12 }}>
              <ShieldAlert size={15} />
              <span>
                Tip de demo: si reenvías la misma <code>Idempotency-Key</code> con los mismos datos, devuelve la misma reserva sin duplicar.
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
