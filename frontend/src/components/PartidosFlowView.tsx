import { FormEvent, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  Flag,
  PackageCheck,
  PackagePlus,
  Receipt,
  RefreshCw,
  Vault,
} from 'lucide-react';
import { ApiError } from '../services/apiClient';
import {
  abrirSesionCaja,
  cerrarSesionJuego,
  crearPrestamo,
  devolverPrestamo,
  fetchComprobantePorLiquidacion,
  fetchImplementos,
  fetchLiquidacionPorSesion,
  fetchPrestamosPorSesion,
  fetchSesiones,
  resolverPago,
  solicitarLiquidacion,
} from '../services/endpoints';
import {
  ComprobanteResponse,
  ImplementoResponse,
  LiquidacionResponse,
  PagoResueltoResponse,
  PrestamoResponse,
  SesionJuegoResponse,
} from '../types/api';
import { formatCop, formatTimeShort } from '../utils/format';

interface Props {
  initialSesionId?: string | null;
  isOperatorOrAdmin: boolean;
  activeCajaSesionId: string | null;
  onCajaOpened: (sesionCajaId: string) => void;
}

interface LoanDraftItem {
  implementoId: string;
  cantidad: number;
}

interface ReturnItemState {
  detallePrestamoId: string;
  implementoNombre: string;
  cantidadEntregada: number;
  cantidadDevueltaBuena: number;
  cantidadDanada: number;
  cantidadPerdida: number;
  observacionNovedad: string;
}

export function PartidosFlowView({
  initialSesionId,
  isOperatorOrAdmin,
  activeCajaSesionId,
  onCajaOpened,
}: Props) {
  const [sesiones, setSesiones] = useState<SesionJuegoResponse[]>([]);
  const [soloActivas, setSoloActivas] = useState(false);
  const [selectedId, setSelectedId] = useState<string>(initialSesionId ?? '');

  const [implementos, setImplementos] = useState<ImplementoResponse[]>([]);
  const [prestamos, setPrestamos] = useState<PrestamoResponse[]>([]);
  const [liquidacion, setLiquidacion] = useState<LiquidacionResponse | null>(null);
  const [comprobante, setComprobante] = useState<ComprobanteResponse | null>(null);
  const [ultimoPago, setUltimoPago] = useState<PagoResueltoResponse | null>(null);

  const [loadingList, setLoadingList] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Loan creation form state
  const [selectedImpId, setSelectedImpId] = useState('');
  const [loanQty, setLoanQty] = useState(1);
  const [loanDraftItems, setLoanDraftItems] = useState<LoanDraftItem[]>([]);
  const [loanObs, setLoanObs] = useState('Entrega en recepción');

  // Return modal / inline editor state
  const [returningLoanId, setReturningLoanId] = useState<string | null>(null);
  const [returnItems, setReturnItems] = useState<ReturnItemState[]>([]);

  // Inline cashbox open state
  const [saldoInicialCaja, setSaldoInicialCaja] = useState(100000);

  // Payment form state
  const [metodoPago, setMetodoPago] = useState<'EFECTIVO' | 'TRANSFERENCIA' | 'DATAFONO'>('EFECTIVO');
  const [referenciaTransaccion, setReferenciaTransaccion] = useState('');
  const [montoPago, setMontoPago] = useState<number>(0);

  const selectedSesion = sesiones.find((s) => s.id === selectedId) ?? null;

  async function loadSesiones(keepId?: string) {
    setLoadingList(true);
    try {
      const [list, imps] = await Promise.all([
        fetchSesiones(soloActivas),
        fetchImplementos(true).catch(() => [] as ImplementoResponse[]),
      ]);
      const sorted = [...list].sort((a, b) => {
        const order = { ACTIVA: 0, LIQUIDACION_SOLICITADA: 1, CERRADA: 2, ANULADA: 3 };
        return (order[a.estado] ?? 9) - (order[b.estado] ?? 9);
      });
      setSesiones(sorted);
      setImplementos(imps);
      if (imps.length > 0 && !selectedImpId) {
        setSelectedImpId(imps[0].id);
      }

      const targetId = keepId || selectedId || initialSesionId;
      if (targetId && sorted.some((s) => s.id === targetId)) {
        setSelectedId(targetId);
      } else if (sorted.length > 0 && !sorted.some((s) => s.id === selectedId)) {
        setSelectedId(sorted[0].id);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error consultando sesiones de juego.');
    } finally {
      setLoadingList(false);
    }
  }

  async function loadSessionDetails(sesion: SesionJuegoResponse) {
    setPrestamos([]);
    setLiquidacion(null);
    setComprobante(null);
    setUltimoPago(null);
    setReturningLoanId(null);

    try {
      const pList = await fetchPrestamosPorSesion(sesion.id).catch(() => [] as PrestamoResponse[]);
      setPrestamos(pList);

      if (sesion.estado !== 'ACTIVA' || sesion.liquidacionId) {
        const liq = await fetchLiquidacionPorSesion(sesion.id).catch(() => null);
        setLiquidacion(liq);
        if (liq) {
          setMontoPago(liq.saldoPendienteCop);
          if (liq.estado === 'PAGADA') {
            const comp = await fetchComprobantePorLiquidacion(liq.id).catch(() => null);
            setComprobante(comp);
          }
        }
      }
    } catch {
      // handled per call
    }
  }

  useEffect(() => {
    void loadSesiones(initialSesionId ?? undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [soloActivas, initialSesionId]);

  useEffect(() => {
    if (selectedSesion) {
      void loadSessionDetails(selectedSesion);
    } else {
      setPrestamos([]);
      setLiquidacion(null);
      setComprobante(null);
    }
  }, [selectedId, sesiones]);

  function addLoanDraftItem() {
    if (!selectedImpId || loanQty < 1) return;
    setLoanDraftItems((prev) => {
      const idx = prev.findIndex((i) => i.implementoId === selectedImpId);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], cantidad: next[idx].cantidad + loanQty };
        return next;
      }
      return [...prev, { implementoId: selectedImpId, cantidad: loanQty }];
    });
  }

  async function handleCrearPrestamo(e: FormEvent) {
    e.preventDefault();
    if (!selectedSesion || loanDraftItems.length === 0) return;
    setBusyAction('prestamo');
    setError(null);
    setNotice(null);
    try {
      const res = await crearPrestamo({
        sesionJuegoId: selectedSesion.id,
        observaciones: loanObs,
        items: loanDraftItems,
      });
      setLoanDraftItems([]);
      setNotice(`Préstamo registrado en equipment-service (${res.id.slice(0, 8)}...). Stock descontado con Kardex.`);
      await loadSesiones(selectedSesion.id);
      await loadSessionDetails(selectedSesion);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo registrar el préstamo.');
    } finally {
      setBusyAction(null);
    }
  }

  function startReturnEditor(loan: PrestamoResponse) {
    setReturningLoanId(loan.id);
    setReturnItems(
      loan.detalles.map((d) => ({
        detallePrestamoId: d.id,
        implementoNombre: d.implementoNombre,
        cantidadEntregada: d.cantidadEntregada,
        cantidadDevueltaBuena: d.cantidadEntregada,
        cantidadDanada: 0,
        cantidadPerdida: 0,
        observacionNovedad: '',
      })),
    );
  }

  function updateReturnRow(index: number, patch: Partial<ReturnItemState>) {
    setReturnItems((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  async function handleDevolverPrestamo(e: FormEvent) {
    e.preventDefault();
    if (!returningLoanId || !selectedSesion) return;

    for (const item of returnItems) {
      const sum = item.cantidadDevueltaBuena + item.cantidadDanada + item.cantidadPerdida;
      if (sum !== item.cantidadEntregada) {
        setError(
          `En "${item.implementoNombre}", buenas + dañadas + perdidas (${sum}) debe igualar la cantidad entregada (${item.cantidadEntregada}).`,
        );
        return;
      }
    }

    setBusyAction('devolver');
    setError(null);
    setNotice(null);
    try {
      const res = await devolverPrestamo(
        returningLoanId,
        returnItems.map((i) => ({
          detallePrestamoId: i.detallePrestamoId,
          cantidadDevueltaBuena: i.cantidadDevueltaBuena,
          cantidadDanada: i.cantidadDanada,
          cantidadPerdida: i.cantidadPerdida,
          observacionNovedad: i.observacionNovedad || undefined,
        })),
      );
      setReturningLoanId(null);
      setNotice(`Devolución procesada con estado ${res.estado}.`);
      await loadSesiones(selectedSesion.id);
      await loadSessionDetails(selectedSesion);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error registrando la devolución.');
    } finally {
      setBusyAction(null);
    }
  }

  async function handleSolicitarLiquidacion() {
    if (!selectedSesion) return;
    setBusyAction('liquidar');
    setError(null);
    setNotice(null);
    try {
      const liq = await solicitarLiquidacion(selectedSesion.id);
      setLiquidacion(liq);
      setMontoPago(liq.saldoPendienteCop);
      setNotice(
        `Liquidación consolidada en billing-service (${liq.id.slice(0, 8)}...) por ${formatCop(liq.totalCop)}. Saldo pendiente: ${formatCop(liq.saldoPendienteCop)}.`,
      );
      await loadSesiones(selectedSesion.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo solicitar la liquidación.');
    } finally {
      setBusyAction(null);
    }
  }

  async function handleAbrirCajaInline(e: FormEvent) {
    e.preventDefault();
    setBusyAction('caja');
    setError(null);
    try {
      const sesionCaja = await abrirSesionCaja(saldoInicialCaja);
      onCajaOpened(sesionCaja.id);
      setNotice(`Sesión de caja abierta (${sesionCaja.id.slice(0, 8)}...) con base ${formatCop(sesionCaja.saldoInicialCop)}.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo abrir la sesión de caja.');
    } finally {
      setBusyAction(null);
    }
  }

  async function handleResolverPago(e: FormEvent) {
    e.preventDefault();
    if (!liquidacion || !selectedSesion || !activeCajaSesionId) return;
    setBusyAction('pago');
    setError(null);
    setNotice(null);
    try {
      const res = await resolverPago(liquidacion.id, {
        sesionCajaId: activeCajaSesionId,
        metodoPago,
        referenciaTransaccion: metodoPago === 'EFECTIVO' ? undefined : referenciaTransaccion || 'REF-GUI',
        montoCop: montoPago,
      });
      setUltimoPago(res);
      setNotice(`Pago confirmado (${res.estadoLiquidacion}) y comprobante emitido: ${res.numeroComprobante}.`);
      await loadSesiones(selectedSesion.id);
      await loadSessionDetails(selectedSesion);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error procesando el pago en caja.');
    } finally {
      setBusyAction(null);
    }
  }

  async function handleCerrarSesion() {
    if (!selectedSesion) return;
    setBusyAction('cerrar');
    setError(null);
    setNotice(null);
    try {
      const closed = await cerrarSesionJuego(selectedSesion.id);
      setNotice(`Partido cerrado (${closed.estado}). La cancha "${closed.canchaNombre}" quedó liberada.`);
      await loadSesiones(closed.id);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo cerrar la sesión de juego.');
    } finally {
      setBusyAction(null);
    }
  }

  // Compute progress steps
  const activeLoans = prestamos.filter((p) => p.estado === 'ACTIVO');
  const hasReturnedLoans = prestamos.some((p) => p.estado !== 'ACTIVO');
  const step1Done = Boolean(selectedSesion);
  const step2Done = prestamos.length > 0 || Boolean(liquidacion);
  const step3Done = (prestamos.length > 0 && activeLoans.length === 0) || Boolean(liquidacion && activeLoans.length === 0);
  const step4Done = Boolean(liquidacion);
  const step5Done = liquidacion?.estado === 'PAGADA' || liquidacion?.estado === 'GRATUITA';
  const step6Done = selectedSesion?.estado === 'CERRADA';

  return (
    <div>
      {!isOperatorOrAdmin && (
        <div className="alert alert-info">
          <span>
            Estás autenticado sin rol operativo (`OPERADOR_SEDE` / `ADMINISTRADOR`). El flujo completo de sesiones,
            préstamos y caja requiere rol de operador o administrador.
          </span>
        </div>
      )}

      {error && (
        <div className="alert alert-error">
          <span>{error}</span>
          <button className="btn btn-sm btn-outline" onClick={() => setError(null)}>
            Cerrar
          </button>
        </div>
      )}
      {notice && (
        <div className="alert alert-success">
          <span>{notice}</span>
          <button className="btn btn-sm btn-outline" onClick={() => setNotice(null)}>
            Cerrar
          </button>
        </div>
      )}

      {/* Session Selector Bar */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <Flag size={18} color="#059669" /> Flujo Operativo Completo del Partido (4 Microservicios)
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#64748b' }}>
              Selecciona una sesión activa o reciente para ejecutar paso a paso: Préstamo → Devolución → Liquidación →
              Pago y Comprobante → Cierre.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <label style={{ fontSize: 12.5, display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={soloActivas}
                onChange={(e) => setSoloActivas(e.target.checked)}
              />
              Solo activas
            </label>
            <button
              className="btn btn-outline btn-sm"
              onClick={() => void loadSesiones()}
              disabled={loadingList}
            >
              <RefreshCw size={13} /> Actualizar
            </button>
          </div>
        </div>

        <div className="form-row" style={{ marginBottom: 0 }}>
          <div className="field">
            <label>Sesión de Juego Seleccionada ({sesiones.length})</label>
            <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
              {sesiones.length === 0 && <option value="">-- No hay sesiones registradas --</option>}
              {sesiones.map((s) => (
                <option key={s.id} value={s.id}>
                  [{s.estado}] {s.canchaNombre} — Cap. {s.nombreCapitan} ({s.fecha} {formatTimeShort(s.horaEntrada)})
                </option>
              ))}
            </select>
          </div>
          {selectedSesion && (
            <div className="field">
              <label>Estado Actual & ID</label>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '7px 10px',
                  background: '#f8fafc',
                  border: '1px solid #cbd5e1',
                  borderRadius: 8,
                }}
              >
                <span
                  className={`badge ${
                    selectedSesion.estado === 'ACTIVA'
                      ? 'badge-blue'
                      : selectedSesion.estado === 'LIQUIDACION_SOLICITADA'
                        ? 'badge-amber'
                        : selectedSesion.estado === 'CERRADA'
                          ? 'badge-green'
                          : 'badge-slate'
                  }`}
                >
                  {selectedSesion.estado}
                </span>
                <span className="mono" style={{ fontSize: 12 }}>
                  {selectedSesion.id}
                </span>
              </div>
            </div>
          )}
        </div>
      </div>

      {!selectedSesion ? (
        <div className="card" style={{ textAlign: 'center', padding: 36, color: '#64748b' }}>
          No hay sesión seleccionada. Ve a <strong>Agenda y Reservas</strong> para hacer check-in a una reserva o registrar
          un ingreso directo (walk-in).
        </div>
      ) : (
        <>
          {/* 6-Step Visual Stepper */}
          <div className="flow-stepper">
            <div className={`step-node ${step1Done ? 'done' : 'active'}`}>
              <div className="step-num">
                <span>PASO 1</span>
                <span>:8080</span>
              </div>
              <strong>Check-in Cancha</strong>
              <div style={{ fontSize: 11.5, color: '#475569', marginTop: 2 }}>{selectedSesion.canchaNombre}</div>
            </div>
            <div className={`step-node ${step2Done ? 'done' : step1Done ? 'active' : ''}`}>
              <div className="step-num">
                <span>PASO 2</span>
                <span>:8082</span>
              </div>
              <strong>Préstamo Implementos</strong>
              <div style={{ fontSize: 11.5, color: '#475569', marginTop: 2 }}>{prestamos.length} préstamo(s)</div>
            </div>
            <div className={`step-node ${step3Done ? 'done' : activeLoans.length > 0 ? 'active' : ''}`}>
              <div className="step-num">
                <span>PASO 3</span>
                <span>:8082</span>
              </div>
              <strong>Devolución / Novedad</strong>
              <div style={{ fontSize: 11.5, color: '#475569', marginTop: 2 }}>
                {activeLoans.length > 0
                  ? `${activeLoans.length} pendiente(s)`
                  : hasReturnedLoans
                    ? 'Todo devuelto'
                    : 'Sin implementos'}
              </div>
            </div>
            <div className={`step-node ${step4Done ? 'done' : step3Done ? 'active' : ''}`}>
              <div className="step-num">
                <span>PASO 4</span>
                <span>:8080→83</span>
              </div>
              <strong>Liquidación Consolidada</strong>
              <div style={{ fontSize: 11.5, color: '#475569', marginTop: 2 }}>
                {liquidacion ? formatCop(liquidacion.totalCop) : 'Pendiente generar'}
              </div>
            </div>
            <div className={`step-node ${step5Done ? 'done' : step4Done ? 'active' : ''}`}>
              <div className="step-num">
                <span>PASO 5</span>
                <span>:8083</span>
              </div>
              <strong>Pago en Caja + Ticket</strong>
              <div style={{ fontSize: 11.5, color: '#475569', marginTop: 2 }}>
                {comprobante ? comprobante.numeroComprobante : liquidacion ? liquidacion.estado : 'En espera'}
              </div>
            </div>
            <div className={`step-node ${step6Done ? 'done' : step5Done ? 'active' : ''}`}>
              <div className="step-num">
                <span>PASO 6</span>
                <span>:8080</span>
              </div>
              <strong>Cierre y Liberación</strong>
              <div style={{ fontSize: 11.5, color: '#475569', marginTop: 2 }}>
                {step6Done ? 'Cancha liberada' : 'Pendiente cerrar'}
              </div>
            </div>
          </div>

          <div className="grid-2">
            {/* LEFT COLUMN: Equipment Loans & Returns */}
            <div>
              {/* STEP 2 CARD */}
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">
                    <PackagePlus size={17} color="#7c3aed" /> Paso 2: Préstamo de Implementos (`equipment-service`)
                  </h3>
                  <span className="badge badge-purple">:8082</span>
                </div>

                {selectedSesion.estado === 'CERRADA' ? (
                  <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>
                    La sesión ya está cerrada; no se permiten nuevos préstamos.
                  </p>
                ) : (
                  <form onSubmit={handleCrearPrestamo}>
                    <div className="form-row">
                      <div className="field">
                        <label>Implemento con stock disponible</label>
                        <select value={selectedImpId} onChange={(e) => setSelectedImpId(e.target.value)}>
                          {implementos.map((imp) => (
                            <option key={imp.id} value={imp.id}>
                              {imp.nombre} (Disp: {imp.stockDisponible}) [{imp.codigoTarifa}]
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="field" style={{ maxWidth: 110 }}>
                        <label>Cantidad</label>
                        <input
                          type="number"
                          min={1}
                          value={loanQty}
                          onChange={(e) => setLoanQty(Number(e.target.value))}
                        />
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
                      <button type="button" className="btn btn-outline btn-sm" onClick={addLoanDraftItem}>
                        + Agregar al préstamo
                      </button>
                      {loanDraftItems.length > 0 && (
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => setLoanDraftItems([])}
                        >
                          Limpiar lista
                        </button>
                      )}
                    </div>

                    {loanDraftItems.length > 0 && (
                      <div
                        style={{
                          background: '#f8fafc',
                          border: '1px solid #e2e8f0',
                          borderRadius: 8,
                          padding: 10,
                          marginBottom: 12,
                        }}
                      >
                        {loanDraftItems.map((item) => {
                          const imp = implementos.find((x) => x.id === item.implementoId);
                          return (
                            <div
                              key={item.implementoId}
                              style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, padding: '3px 0' }}
                            >
                              <span>{imp?.nombre ?? item.implementoId}</span>
                              <strong>x{item.cantidad}</strong>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="field" style={{ marginBottom: 12 }}>
                      <label>Observaciones</label>
                      <input value={loanObs} onChange={(e) => setLoanObs(e.target.value)} />
                    </div>

                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={busyAction !== null || loanDraftItems.length === 0}
                    >
                      {busyAction === 'prestamo' ? 'Registrando...' : 'Confirmar Préstamo'}
                    </button>
                  </form>
                )}
              </div>

              {/* STEP 3 CARD */}
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">
                    <PackageCheck size={17} color="#059669" /> Paso 3: Préstamos y Devoluciones (`equipment-service`)
                  </h3>
                  <span className="badge badge-purple">:8082</span>
                </div>

                {prestamos.length === 0 ? (
                  <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>
                    No se han registrado préstamos de implementos en esta sesión. Puedes continuar directo al Paso 4.
                  </p>
                ) : (
                  prestamos.map((loan) => (
                    <div
                      key={loan.id}
                      style={{
                        border: '1px solid #e2e8f0',
                        borderRadius: 10,
                        padding: 12,
                        marginBottom: 10,
                        background: loan.estado === 'ACTIVO' ? '#fffbeb' : '#f8fafc',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                        <span className="mono" style={{ fontSize: 12 }}>
                          Préstamo #{loan.id.slice(0, 8)}
                        </span>
                        <span
                          className={`badge ${
                            loan.estado === 'ACTIVO'
                              ? 'badge-amber'
                              : loan.estado === 'DEVUELTO'
                                ? 'badge-green'
                                : 'badge-red'
                          }`}
                        >
                          {loan.estado}
                        </span>
                      </div>

                      {loan.detalles.map((d) => (
                        <div key={d.id} style={{ fontSize: 12.5, padding: '3px 0', borderTop: '1px dashed #e2e8f0' }}>
                          <strong>{d.implementoNombre}</strong> — Entregado: {d.cantidadEntregada} | Buenas:{' '}
                          {d.cantidadDevuelta} | Dañadas: {d.cantidadDanada} | Perdidas: {d.cantidadPerdida}{' '}
                          <span className="badge badge-slate">{d.estadoRetorno}</span>
                        </div>
                      ))}

                      {loan.estado === 'ACTIVO' && returningLoanId !== loan.id && (
                        <button
                          className="btn btn-dark btn-sm"
                          style={{ marginTop: 10 }}
                          onClick={() => startReturnEditor(loan)}
                        >
                          Registrar Devolución
                        </button>
                      )}

                      {returningLoanId === loan.id && (
                        <form onSubmit={handleDevolverPrestamo} style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid #cbd5e1' }}>
                          <div style={{ fontSize: 12.5, fontWeight: 700, marginBottom: 8 }}>
                            Clasificación de retorno (buenas / dañadas / perdidas):
                          </div>
                          {returnItems.map((row, idx) => (
                            <div
                              key={row.detallePrestamoId}
                              style={{ background: '#fff', padding: 10, borderRadius: 8, border: '1px solid #e2e8f0', marginBottom: 8 }}
                            >
                              <div style={{ fontSize: 12.5, fontWeight: 600, marginBottom: 6 }}>
                                {row.implementoNombre} (Entregadas: {row.cantidadEntregada})
                              </div>
                              <div className="form-row" style={{ marginBottom: 6 }}>
                                <div className="field">
                                  <label>Buenas</label>
                                  <input
                                    type="number"
                                    min={0}
                                    max={row.cantidadEntregada}
                                    value={row.cantidadDevueltaBuena}
                                    onChange={(e) =>
                                      updateReturnRow(idx, { cantidadDevueltaBuena: Number(e.target.value) })
                                    }
                                  />
                                </div>
                                <div className="field">
                                  <label>Dañadas (penalidad)</label>
                                  <input
                                    type="number"
                                    min={0}
                                    max={row.cantidadEntregada}
                                    value={row.cantidadDanada}
                                    onChange={(e) => updateReturnRow(idx, { cantidadDanada: Number(e.target.value) })}
                                  />
                                </div>
                                <div className="field">
                                  <label>Perdidas (reposición)</label>
                                  <input
                                    type="number"
                                    min={0}
                                    max={row.cantidadEntregada}
                                    value={row.cantidadPerdida}
                                    onChange={(e) => updateReturnRow(idx, { cantidadPerdida: Number(e.target.value) })}
                                  />
                                </div>
                              </div>
                              <div className="field">
                                <label>Observación de novedad (opcional)</label>
                                <input
                                  value={row.observacionNovedad}
                                  onChange={(e) => updateReturnRow(idx, { observacionNovedad: e.target.value })}
                                  placeholder="Ej. Balón pinchado o extraviado"
                                />
                              </div>
                            </div>
                          ))}
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button type="submit" className="btn btn-primary btn-sm" disabled={busyAction !== null}>
                              {busyAction === 'devolver' ? 'Procesando...' : 'Confirmar Devolución'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={() => setReturningLoanId(null)}
                            >
                              Cancelar
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* RIGHT COLUMN: Settlement, Payment, Receipt & Close */}
            <div>
              {/* STEP 4 CARD */}
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">
                    <ClipboardCheck size={17} color="#2563eb" /> Paso 4: Liquidación Consolidada
                  </h3>
                  <span className="badge badge-blue">Courts → Equipment → Billing</span>
                </div>

                {!liquidacion ? (
                  <div>
                    <p style={{ fontSize: 13, color: '#475569', marginTop: 0 }}>
                      Al solicitar la liquidación, <code>courts-service</code> consulta los cargos en{' '}
                      <code>equipment-service</code> (validando que no haya préstamos activos) y solicita el cálculo con
                      tarifas congeladas en <code>billing-service</code>.
                    </p>
                    {activeLoans.length > 0 && (
                      <div className="alert alert-info" style={{ fontSize: 12.5 }}>
                        <span>
                          Hay {activeLoans.length} préstamo(s) <strong>ACTIVO</strong>. Si presionas el botón antes de
                          devolverlos, verás el bloqueo <strong>HTTP 409 Conflict</strong> entre microservicios.
                        </span>
                      </div>
                    )}
                    <button
                      className="btn btn-primary"
                      onClick={() => void handleSolicitarLiquidacion()}
                      disabled={busyAction !== null || selectedSesion.estado !== 'ACTIVA'}
                    >
                      {busyAction === 'liquidar' ? 'Consolidando liquidación...' : 'Solicitar Liquidación'}
                    </button>
                  </div>
                ) : (
                  <div>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                        gap: 10,
                        marginBottom: 12,
                      }}
                    >
                      <div style={{ background: '#f8fafc', padding: 10, borderRadius: 8 }}>
                        <div style={{ fontSize: 11.5, color: '#64748b' }}>Subtotal Cancha</div>
                        <strong className="tabular">{formatCop(liquidacion.subtotalCanchaCop)}</strong>
                      </div>
                      <div style={{ background: '#f8fafc', padding: 10, borderRadius: 8 }}>
                        <div style={{ fontSize: 11.5, color: '#64748b' }}>Alquiler Implementos</div>
                        <strong className="tabular">{formatCop(liquidacion.subtotalImplementosCop)}</strong>
                      </div>
                      <div style={{ background: '#f8fafc', padding: 10, borderRadius: 8 }}>
                        <div style={{ fontSize: 11.5, color: '#64748b' }}>Penalidades / Daños</div>
                        <strong className="tabular">{formatCop(liquidacion.subtotalPenalidadesCop)}</strong>
                      </div>
                      <div style={{ background: '#f8fafc', padding: 10, borderRadius: 8 }}>
                        <div style={{ fontSize: 11.5, color: '#64748b' }}>Abono Previo Descontado</div>
                        <strong className="tabular">-{formatCop(liquidacion.abonoPrevioCop)}</strong>
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: '12px 14px',
                        borderRadius: 10,
                        background: liquidacion.estado === 'PAGADA' ? '#ecfdf5' : '#eff6ff',
                        border: `1px solid ${liquidacion.estado === 'PAGADA' ? '#6ee7b7' : '#bfdbfe'}`,
                        marginBottom: 12,
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 12, color: '#475569' }}>
                          Total: <strong>{formatCop(liquidacion.totalCop)}</strong>
                        </div>
                        <div style={{ fontSize: 16, fontWeight: 800 }} className="tabular">
                          Saldo Pendiente: {formatCop(liquidacion.saldoPendienteCop)}
                        </div>
                      </div>
                      <span
                        className={`badge ${liquidacion.estado === 'PAGADA' ? 'badge-green' : 'badge-amber'}`}
                      >
                        {liquidacion.estado}
                      </span>
                    </div>

                    <div className="table-wrap">
                      <table>
                        <thead>
                          <tr>
                            <th>Concepto</th>
                            <th>Cant.</th>
                            <th>Unitario</th>
                            <th>Subtotal</th>
                          </tr>
                        </thead>
                        <tbody>
                          {liquidacion.detalles.map((d) => (
                            <tr key={d.id}>
                              <td>
                                <strong>{d.concepto}</strong>
                                <div style={{ fontSize: 11.5, color: '#64748b' }}>{d.descripcion}</div>
                              </td>
                              <td className="tabular">{d.cantidad}</td>
                              <td className="tabular">{formatCop(d.valorUnitarioSnapshotCop)}</td>
                              <td className="tabular">
                                <strong>{formatCop(d.subtotalCop)}</strong>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

              {/* STEP 5 CARD */}
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">
                    <CreditCard size={17} color="#059669" /> Paso 5: Pago en Caja y Comprobante
                  </h3>
                  <span className="badge badge-amber">:8083</span>
                </div>

                {!liquidacion ? (
                  <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>
                    Genera primero la liquidación en el Paso 4 para habilitar el recaudo en caja.
                  </p>
                ) : liquidacion.estado === 'PENDIENTE' ? (
                  <div>
                    {!activeCajaSesionId ? (
                      <form
                        onSubmit={handleAbrirCajaInline}
                        style={{
                          background: '#fffbeb',
                          border: '1px solid #fcd34d',
                          borderRadius: 10,
                          padding: 12,
                          marginBottom: 12,
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 13, marginBottom: 8 }}>
                          <Vault size={16} /> No tienes una sesión de caja abierta en esta pestaña
                        </div>
                        <div className="form-row" style={{ marginBottom: 8 }}>
                          <div className="field">
                            <label>Base inicial en caja (COP)</label>
                            <input
                              type="number"
                              min={0}
                              value={saldoInicialCaja}
                              onChange={(e) => setSaldoInicialCaja(Number(e.target.value))}
                            />
                          </div>
                        </div>
                        <button type="submit" className="btn btn-dark btn-sm" disabled={busyAction !== null}>
                          {busyAction === 'caja' ? 'Abriendo...' : 'Abrir Turno de Caja Ahora'}
                        </button>
                      </form>
                    ) : (
                      <form onSubmit={handleResolverPago}>
                        <div className="alert alert-info" style={{ fontSize: 12 }}>
                          <span>
                            Caja activa: <span className="mono">{activeCajaSesionId.slice(0, 8)}...</span>
                          </span>
                        </div>
                        <div className="form-row">
                          <div className="field">
                            <label>Método de pago</label>
                            <select
                              value={metodoPago}
                              onChange={(e) =>
                                setMetodoPago(e.target.value as 'EFECTIVO' | 'TRANSFERENCIA' | 'DATAFONO')
                              }
                            >
                              <option value="EFECTIVO">EFECTIVO</option>
                              <option value="TRANSFERENCIA">TRANSFERENCIA</option>
                              <option value="DATAFONO">DATAFONO</option>
                            </select>
                          </div>
                          <div className="field">
                            <label>Monto a pagar (COP)</label>
                            <input
                              type="number"
                              min={0}
                              value={montoPago}
                              onChange={(e) => setMontoPago(Number(e.target.value))}
                            />
                          </div>
                        </div>
                        {metodoPago !== 'EFECTIVO' && (
                          <div className="field" style={{ marginBottom: 12 }}>
                            <label>Referencia de transacción</label>
                            <input
                              value={referenciaTransaccion}
                              onChange={(e) => setReferenciaTransaccion(e.target.value)}
                              placeholder="Ej. NEQ-849201"
                            />
                          </div>
                        )}
                        <button type="submit" className="btn btn-primary" disabled={busyAction !== null}>
                          {busyAction === 'pago' ? 'Registrando pago...' : 'Registrar Pago y Emitir Comprobante'}
                        </button>
                      </form>
                    )}
                  </div>
                ) : (
                  <div
                    style={{
                      background: '#ecfdf5',
                      border: '1px solid #6ee7b7',
                      borderRadius: 10,
                      padding: 14,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, color: '#065f46' }}>
                      <Receipt size={18} />
                      Comprobante Emitido:{' '}
                      <span className="mono">
                        {comprobante?.numeroComprobante ?? ultimoPago?.numeroComprobante ?? 'PAGADA'}
                      </span>
                    </div>
                    <div style={{ fontSize: 13, marginTop: 6, color: '#047857' }}>
                      Total recaudado:{' '}
                      <strong className="tabular">
                        {formatCop(comprobante?.totalPagadoCop ?? ultimoPago?.montoPagadoCop ?? liquidacion.totalCop)}
                      </strong>
                    </div>
                  </div>
                )}
              </div>

              {/* STEP 6 CARD */}
              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">
                    <CheckCircle2 size={17} color="#059669" /> Paso 6: Cierre de Sesión y Liberación de Cancha
                  </h3>
                  <span className="badge badge-blue">:8080 → :8083</span>
                </div>

                {selectedSesion.estado === 'CERRADA' ? (
                  <div className="alert alert-success" style={{ marginBottom: 0 }}>
                    <span>
                      <strong>PARTIDO CERRADO (`CERRADA`):</strong> La cancha <strong>{selectedSesion.canchaNombre}</strong>{' '}
                      quedó liberada y el ciclo completo entre los 4 microservicios finalizó con éxito.
                    </span>
                  </div>
                ) : (
                  <div>
                    <p style={{ fontSize: 13, color: '#475569', marginTop: 0 }}>
                      <code>courts-service</code> verifica en <code>billing-service</code> que la liquidación esté en estado{' '}
                      <strong>PAGADA</strong> o <strong>GRATUITA</strong> antes de cerrar y liberar la cancha.
                    </p>
                    <button
                      className="btn btn-dark"
                      onClick={() => void handleCerrarSesion()}
                      disabled={busyAction !== null}
                    >
                      {busyAction === 'cerrar' ? 'Cerrando sesión...' : 'Cerrar Sesión de Juego'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
