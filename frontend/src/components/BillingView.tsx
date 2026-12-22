import { FormEvent, useEffect, useState } from 'react';
import { Banknote, Receipt, RefreshCw, Search, Vault } from 'lucide-react';
import { ApiError } from '../services/apiClient';
import {
  abrirSesionCaja,
  actualizarTarifasVigentes,
  cerrarSesionCaja,
  consultarArqueoCaja,
  fetchCajas,
  fetchComprobantePorLiquidacion,
  fetchLiquidacion,
  fetchLiquidacionPorSesion,
  fetchTarifasVigentes,
} from '../services/endpoints';
import {
  CajaResponse,
  ComprobanteResponse,
  LiquidacionResponse,
  SesionCajaResponse,
  TarifasVigentesResponse,
} from '../types/api';
import { formatCop } from '../utils/format';

interface Props {
  isAdmin: boolean;
  isOperatorOrAdmin: boolean;
  activeCajaSesionId: string | null;
  onCajaChanged: (sesionCajaId: string | null) => void;
}

export function BillingView({
  isAdmin,
  isOperatorOrAdmin,
  activeCajaSesionId,
  onCajaChanged,
}: Props) {
  const [cajas, setCajas] = useState<CajaResponse[]>([]);
  const [selectedCajaId, setSelectedCajaId] = useState('');
  const [saldoInicial, setSaldoInicial] = useState(100000);
  const [sesionCaja, setSesionCaja] = useState<SesionCajaResponse | null>(null);
  const [saldoCierreDeclarado, setSaldoCierreDeclarado] = useState(100000);
  const [connectCajaInput, setConnectCajaInput] = useState('');

  const [tarifas, setTarifas] = useState<TarifasVigentesResponse | null>(null);

  // Admin tariff quick update state
  const [tipoCanchaEdit, setTipoCanchaEdit] = useState('FUTBOL_5');
  const [franjaEdit, setFranjaEdit] = useState('DIURNA');
  const [valorHoraEdit, setValorHoraEdit] = useState(90000);

  // Lookup state
  const [lookupId, setLookupId] = useState('');
  const [lookupMode, setLookupMode] = useState<'liquidacion' | 'sesion'>('sesion');
  const [foundLiq, setFoundLiq] = useState<LiquidacionResponse | null>(null);
  const [foundComp, setFoundComp] = useState<ComprobanteResponse | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function loadBillingData() {
    setError(null);
    try {
      const [tarRes, cajasRes] = await Promise.all([
        fetchTarifasVigentes(),
        isOperatorOrAdmin ? fetchCajas().catch(() => [] as CajaResponse[]) : Promise.resolve([] as CajaResponse[]),
      ]);
      setTarifas(tarRes);
      setCajas(cajasRes);
      if (cajasRes.length > 0 && !selectedCajaId) {
        setSelectedCajaId(cajasRes[0].id);
      }

      if (activeCajaSesionId && isOperatorOrAdmin) {
        const arqueo = await consultarArqueoCaja(activeCajaSesionId).catch(() => null);
        setSesionCaja(arqueo);
        if (arqueo) {
          setSaldoCierreDeclarado(arqueo.saldoInicialCop + arqueo.totalEfectivoCop);
        }
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error consultando información de billing-service.');
    }
  }

  useEffect(() => {
    void loadBillingData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeCajaSesionId, isOperatorOrAdmin]);

  async function handleAbrirCaja(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const res = await abrirSesionCaja(saldoInicial, selectedCajaId || undefined);
      setSesionCaja(res);
      onCajaChanged(res.id);
      setNotice(`Turno de caja abierto (${res.id}).`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo abrir la caja.');
    }
  }

  async function handleCerrarCaja(e: FormEvent) {
    e.preventDefault();
    if (!sesionCaja) return;
    setError(null);
    setNotice(null);
    try {
      const closed = await cerrarSesionCaja(sesionCaja.id, saldoCierreDeclarado);
      setSesionCaja(closed);
      setNotice(
        `Caja cerrada (${closed.estado}). Diferencia de arqueo: ${formatCop(closed.diferenciaArqueoCop)}.`,
      );
      onCajaChanged(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error al cerrar la sesión de caja.');
    }
  }

  async function handleConectarCaja(e: FormEvent) {
    e.preventDefault();
    if (!connectCajaInput.trim()) return;
    setError(null);
    try {
      const arqueo = await consultarArqueoCaja(connectCajaInput.trim());
      setSesionCaja(arqueo);
      onCajaChanged(arqueo.estado === 'ABIERTA' ? arqueo.id : null);
      setNotice(`Sesión de caja cargada (${arqueo.estado}).`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se encontró esa sesión de caja.');
    }
  }

  async function handleActualizarTarifa(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const updated = await actualizarTarifasVigentes({
        canchas: [{ tipoCancha: tipoCanchaEdit, franja: franjaEdit, valorHoraCop: valorHoraEdit }],
      });
      setTarifas(updated);
      setNotice(`Tarifa actualizada para ${tipoCanchaEdit} / ${franjaEdit}: ${formatCop(valorHoraEdit)}.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error actualizando tarifas.');
    }
  }

  async function handleBuscarLiquidacion(e: FormEvent) {
    e.preventDefault();
    if (!lookupId.trim()) return;
    setError(null);
    setFoundLiq(null);
    setFoundComp(null);
    try {
      const liq =
        lookupMode === 'liquidacion'
          ? await fetchLiquidacion(lookupId.trim())
          : await fetchLiquidacionPorSesion(lookupId.trim());
      setFoundLiq(liq);
      if (liq.estado === 'PAGADA') {
        const comp = await fetchComprobantePorLiquidacion(liq.id).catch(() => null);
        setFoundComp(comp);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se encontró la liquidación solicitada.');
    }
  }

  return (
    <div>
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

      <div className="grid-2">
        {/* Cashbox Card */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Vault size={18} color="#d97706" /> Control de Caja y Arqueo (:8083)
            </h2>
            <button className="btn btn-outline btn-sm" onClick={() => void loadBillingData()}>
              <RefreshCw size={13} />
            </button>
          </div>

          {!isOperatorOrAdmin ? (
            <p style={{ fontSize: 13, color: '#64748b' }}>
              La gestión de caja y arqueo es exclusiva de `OPERADOR_SEDE` y `ADMINISTRADOR`.
            </p>
          ) : (
            <>
              {(!sesionCaja || sesionCaja.estado === 'CERRADA') && (
                <form onSubmit={handleAbrirCaja} style={{ marginBottom: 14 }}>
                  <div className="form-row">
                    <div className="field">
                      <label>Caja</label>
                      <select value={selectedCajaId} onChange={(e) => setSelectedCajaId(e.target.value)}>
                        {cajas.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.nombre} ({c.codigo})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label>Saldo inicial (COP)</label>
                      <input
                        type="number"
                        min={0}
                        required
                        value={saldoInicial}
                        onChange={(e) => setSaldoInicial(Number(e.target.value))}
                      />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary">
                    Abrir Turno de Caja
                  </button>
                </form>
              )}

              {sesionCaja && (
                <div
                  style={{
                    background: '#f8fafc',
                    border: '1px solid #cbd5e1',
                    borderRadius: 10,
                    padding: 14,
                    marginBottom: 14,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                    <span className="mono" style={{ fontSize: 12 }}>
                      Sesión: {sesionCaja.id}
                    </span>
                    <span className={`badge ${sesionCaja.estado === 'ABIERTA' ? 'badge-green' : 'badge-slate'}`}>
                      {sesionCaja.estado}
                    </span>
                  </div>
                  <div className="grid-2" style={{ gap: 8, fontSize: 13 }}>
                    <div>
                      Base inicial: <strong className="tabular">{formatCop(sesionCaja.saldoInicialCop)}</strong>
                    </div>
                    <div>
                      Efectivo: <strong className="tabular">{formatCop(sesionCaja.totalEfectivoCop)}</strong>
                    </div>
                    <div>
                      Transferencias: <strong className="tabular">{formatCop(sesionCaja.totalTransferenciaCop)}</strong>
                    </div>
                    <div>
                      Datáfono: <strong className="tabular">{formatCop(sesionCaja.totalDatafonoCop)}</strong>
                    </div>
                  </div>

                  {sesionCaja.estado === 'CERRADA' && (
                    <div style={{ marginTop: 10, fontSize: 13, color: '#065f46' }}>
                      Declarado: <strong>{formatCop(sesionCaja.saldoCierreDeclaradoCop)}</strong> | Diferencia:{' '}
                      <strong>{formatCop(sesionCaja.diferenciaArqueoCop)}</strong>
                    </div>
                  )}

                  {sesionCaja.estado === 'ABIERTA' && (
                    <form
                      onSubmit={handleCerrarCaja}
                      style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #e2e8f0' }}
                    >
                      <div className="form-row">
                        <div className="field">
                          <label>Efectivo contado al cierre (COP)</label>
                          <input
                            type="number"
                            min={0}
                            required
                            value={saldoCierreDeclarado}
                            onChange={(e) => setSaldoCierreDeclarado(Number(e.target.value))}
                          />
                        </div>
                      </div>
                      <button type="submit" className="btn btn-dark btn-sm">
                        Cerrar Caja y Calcular Arqueo
                      </button>
                    </form>
                  )}
                </div>
              )}

              <form onSubmit={handleConectarCaja} style={{ display: 'flex', gap: 8, alignItems: 'flex-end' }}>
                <div className="field" style={{ flex: 1 }}>
                  <label>Consultar / Reconectar por ID de Sesión de Caja</label>
                  <input
                    value={connectCajaInput}
                    onChange={(e) => setConnectCajaInput(e.target.value)}
                    placeholder="UUID de sesión de caja..."
                  />
                </div>
                <button type="submit" className="btn btn-outline">
                  Consultar
                </button>
              </form>
            </>
          )}
        </div>

        {/* Lookup Settlement & Receipt */}
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">
              <Search size={18} color="#2563eb" /> Consultar Liquidación y Comprobante
            </h2>
          </div>

          <form onSubmit={handleBuscarLiquidacion}>
            <div className="form-row">
              <div className="field" style={{ maxWidth: 180 }}>
                <label>Buscar por</label>
                <select value={lookupMode} onChange={(e) => setLookupMode(e.target.value as 'liquidacion' | 'sesion')}>
                  <option value="sesion">ID Sesión Juego</option>
                  <option value="liquidacion">ID Liquidación</option>
                </select>
              </div>
              <div className="field">
                <label>UUID</label>
                <input
                  value={lookupId}
                  onChange={(e) => setLookupId(e.target.value)}
                  placeholder="Pega el UUID..."
                />
              </div>
            </div>
            <button type="submit" className="btn btn-dark btn-sm">
              Consultar en Billing
            </button>
          </form>

          {foundLiq && (
            <div style={{ marginTop: 14, padding: 12, background: '#f8fafc', borderRadius: 10, fontSize: 13 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                <strong>{foundLiq.canchaNombre}</strong>
                <span className={`badge ${foundLiq.estado === 'PAGADA' ? 'badge-green' : 'badge-amber'}`}>
                  {foundLiq.estado}
                </span>
              </div>
              <div>Total: {formatCop(foundLiq.totalCop)} | Saldo pendiente: {formatCop(foundLiq.saldoPendienteCop)}</div>
              {foundComp && (
                <div style={{ marginTop: 6, color: '#065f46', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Receipt size={15} /> Comprobante: <strong className="mono">{foundComp.numeroComprobante}</strong>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Tariffs Card */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">
            <Banknote size={18} color="#059669" /> Tarifario Vigente en COP (`billing-service`)
          </h3>
        </div>

        <div className="grid-2">
          <div className="table-wrap">
            <h4 style={{ marginTop: 0, fontSize: 13.5 }}>Tarifas de Cancha</h4>
            <table>
              <thead>
                <tr>
                  <th>Tipo</th>
                  <th>Franja</th>
                  <th>Valor Hora</th>
                </tr>
              </thead>
              <tbody>
                {(tarifas?.canchas ?? []).map((t) => (
                  <tr key={t.id}>
                    <td>
                      <strong>{t.tipoCancha}</strong>
                    </td>
                    <td>{t.franja}</td>
                    <td className="tabular">
                      <strong>{formatCop(t.valorHoraCop)}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="table-wrap">
            <h4 style={{ marginTop: 0, fontSize: 13.5 }}>Tarifas de Implementos y Reposición</h4>
            <table>
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Alquiler</th>
                  <th>Reposición</th>
                </tr>
              </thead>
              <tbody>
                {(tarifas?.implementos ?? []).map((t) => (
                  <tr key={t.id}>
                    <td>
                      <span className="mono">{t.codigoTarifa}</span>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>{t.nombreReferencia}</div>
                    </td>
                    <td className="tabular">{formatCop(t.valorAlquilerCop)}</td>
                    <td className="tabular">{formatCop(t.valorReposicionCop)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {isAdmin && (
          <form
            onSubmit={handleActualizarTarifa}
            style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid #e2e8f0' }}
          >
            <h4 style={{ margin: '0 0 10px', fontSize: 13.5 }}>Actualizar Tarifa de Cancha (Admin)</h4>
            <div className="form-row">
              <div className="field">
                <label>Tipo de Cancha</label>
                <select value={tipoCanchaEdit} onChange={(e) => setTipoCanchaEdit(e.target.value)}>
                  <option value="FUTBOL_5">FUTBOL_5</option>
                  <option value="FUTBOL_7">FUTBOL_7</option>
                  <option value="FUTBOL_8">FUTBOL_8</option>
                  <option value="FUTBOL_11">FUTBOL_11</option>
                </select>
              </div>
              <div className="field">
                <label>Franja</label>
                <select value={franjaEdit} onChange={(e) => setFranjaEdit(e.target.value)}>
                  <option value="DIURNA">DIURNA</option>
                  <option value="NOCTURNA">NOCTURNA</option>
                </select>
              </div>
              <div className="field">
                <label>Nuevo Valor Hora (COP)</label>
                <input
                  type="number"
                  min={1000}
                  step={1000}
                  value={valorHoraEdit}
                  onChange={(e) => setValorHoraEdit(Number(e.target.value))}
                />
              </div>
            </div>
            <button type="submit" className="btn btn-primary btn-sm">
              Guardar Nueva Tarifa
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
