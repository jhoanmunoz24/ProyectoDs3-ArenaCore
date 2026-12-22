import { FormEvent, useEffect, useState } from 'react';
import { History, Package, Plus, RefreshCw, Sliders } from 'lucide-react';
import { ApiError } from '../services/apiClient';
import {
  ajustarStockImplemento,
  createImplemento,
  fetchImplementos,
  fetchKardexImplemento,
} from '../services/endpoints';
import { ImplementoResponse, MovimientoInventarioResponse } from '../types/api';

interface Props {
  isAdmin: boolean;
}

export function EquipmentView({ isAdmin }: Props) {
  const [implementos, setImplementos] = useState<ImplementoResponse[]>([]);
  const [kardexTarget, setKardexTarget] = useState<ImplementoResponse | null>(null);
  const [kardex, setKardex] = useState<MovimientoInventarioResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Create form (Admin)
  const [categoriaCodigo, setCategoriaCodigo] = useState('BALON');
  const [codigo, setCodigo] = useState('');
  const [nombre, setNombre] = useState('');
  const [stockInicial, setStockInicial] = useState(5);
  const [codigoTarifa, setCodigoTarifa] = useState('TAR_BALON_PRO');

  // Stock adjustment form (Admin)
  const [adjustTarget, setAdjustTarget] = useState<ImplementoResponse | null>(null);
  const [tipoMovimiento, setTipoMovimiento] = useState('ENTRADA_COMPRA');
  const [cantidad, setCantidad] = useState(2);
  const [observacion, setObservacion] = useState('Reposición de inventario');

  async function loadData() {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchImplementos(false);
      setImplementos(list);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error consultando el catálogo de implementos.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadData();
  }, []);

  async function handleVerKardex(imp: ImplementoResponse) {
    setKardexTarget(imp);
    setError(null);
    try {
      const rows = await fetchKardexImplemento(imp.id);
      setKardex(rows);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo cargar el Kardex del implemento.');
    }
  }

  async function handleCreateImplemento(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      const created = await createImplemento({
        categoriaCodigo,
        codigo,
        nombre,
        stockInicial,
        codigoTarifa,
      });
      setCodigo('');
      setNombre('');
      setNotice(`Implemento "${created.nombre}" creado con stock inicial ${created.stockTotal}.`);
      await loadData();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error creando implemento.');
    }
  }

  async function handleAjustarStock(e: FormEvent) {
    e.preventDefault();
    if (!adjustTarget) return;
    setError(null);
    setNotice(null);
    try {
      const updated = await ajustarStockImplemento(adjustTarget.id, {
        tipoMovimiento,
        cantidad,
        observacion,
      });
      setNotice(`Stock actualizado para "${updated.nombre}": disponible ${updated.stockDisponible}/${updated.stockTotal}.`);
      setAdjustTarget(null);
      await loadData();
      if (kardexTarget?.id === updated.id) {
        await handleVerKardex(updated);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error ajustando inventario.');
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

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">
            <Package size={18} color="#7c3aed" /> Catálogo de Implementos Deportivos & Kardex (:8082)
          </h2>
          <button className="btn btn-outline btn-sm" onClick={() => void loadData()} disabled={loading}>
            <RefreshCw size={13} /> Actualizar
          </button>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Implemento</th>
                <th>Categoría</th>
                <th>Tarifa Ref.</th>
                <th>Disponible / Total</th>
                <th>Mantenimiento</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {implementos.map((imp) => {
                const pct = imp.stockTotal > 0 ? Math.round((imp.stockDisponible / imp.stockTotal) * 100) : 0;
                return (
                  <tr key={imp.id}>
                    <td className="mono">{imp.codigo}</td>
                    <td>
                      <strong>{imp.nombre}</strong>
                    </td>
                    <td>
                      <span className="badge badge-purple">{imp.categoriaCodigo}</span>
                    </td>
                    <td className="mono">{imp.codigoTarifa}</td>
                    <td style={{ minWidth: 160 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                        <strong className="tabular">
                          {imp.stockDisponible} / {imp.stockTotal}
                        </strong>
                        <span>{pct}%</span>
                      </div>
                      <div style={{ height: 6, background: '#e2e8f0', borderRadius: 99, overflow: 'hidden', marginTop: 3 }}>
                        <div
                          style={{
                            width: `${pct}%`,
                            height: '100%',
                            background: pct > 40 ? '#10b981' : pct > 15 ? '#f59e0b' : '#ef4444',
                          }}
                        />
                      </div>
                    </td>
                    <td className="tabular">{imp.stockMantenimiento}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button className="btn btn-outline btn-sm" onClick={() => void handleVerKardex(imp)}>
                          <History size={13} /> Kardex
                        </button>
                        {isAdmin && (
                          <button className="btn btn-dark btn-sm" onClick={() => setAdjustTarget(imp)}>
                            <Sliders size={13} /> Ajustar
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {implementos.length === 0 && (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: '#64748b', padding: 20 }}>
                    No hay implementos cargados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid-2">
        {kardexTarget && (
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                <History size={17} color="#2563eb" /> Kardex: {kardexTarget.nombre}
              </h3>
              <button className="btn btn-outline btn-sm" onClick={() => setKardexTarget(null)}>
                Cerrar
              </button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Movimiento</th>
                    <th>Cant.</th>
                    <th>Stock</th>
                    <th>Observación</th>
                  </tr>
                </thead>
                <tbody>
                  {kardex.map((k) => (
                    <tr key={k.id}>
                      <td>
                        <span className="badge badge-slate">{k.tipoMovimiento}</span>
                      </td>
                      <td className="tabular">{k.cantidad}</td>
                      <td className="tabular">
                        {k.stockAnterior} → <strong>{k.stockNuevo}</strong>
                      </td>
                      <td style={{ fontSize: 12 }}>{k.observacion}</td>
                    </tr>
                  ))}
                  {kardex.length === 0 && (
                    <tr>
                      <td colSpan={4} style={{ textAlign: 'center', color: '#64748b' }}>
                        Sin movimientos registrados.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {isAdmin && (
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">
                <Plus size={17} color="#059669" /> Crear Nuevo Implemento (Admin)
              </h3>
            </div>
            <form onSubmit={handleCreateImplemento}>
              <div className="form-row">
                <div className="field">
                  <label>Categoría</label>
                  <select value={categoriaCodigo} onChange={(e) => setCategoriaCodigo(e.target.value)}>
                    <option value="BALON">BALON</option>
                    <option value="PETO">PETO</option>
                    <option value="GUANTE">GUANTE</option>
                    <option value="OTRO">OTRO</option>
                  </select>
                </div>
                <div className="field">
                  <label>Código único</label>
                  <input
                    required
                    value={codigo}
                    onChange={(e) => setCodigo(e.target.value)}
                    placeholder="Ej. BALON_FUTSAL"
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="field">
                  <label>Nombre</label>
                  <input
                    required
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Ej. Balón Futsal Pro"
                  />
                </div>
                <div className="field">
                  <label>Stock inicial</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={stockInicial}
                    onChange={(e) => setStockInicial(Number(e.target.value))}
                  />
                </div>
                <div className="field">
                  <label>Código tarifa (`billing`)</label>
                  <input
                    required
                    value={codigoTarifa}
                    onChange={(e) => setCodigoTarifa(e.target.value)}
                    placeholder="TAR_BALON_PRO"
                  />
                </div>
              </div>
              <button type="submit" className="btn btn-primary">
                Crear Implemento
              </button>
            </form>
          </div>
        )}
      </div>

      {adjustTarget && (
        <div className="modal-backdrop">
          <div className="modal-box">
            <h3 style={{ marginTop: 0 }}>Ajustar Inventario: {adjustTarget.nombre}</h3>
            <form onSubmit={handleAjustarStock}>
              <div className="field" style={{ marginBottom: 12 }}>
                <label>Tipo de Movimiento</label>
                <select value={tipoMovimiento} onChange={(e) => setTipoMovimiento(e.target.value)}>
                  <option value="ENTRADA_COMPRA">ENTRADA_COMPRA (+)</option>
                  <option value="BAJA_DANO">BAJA_DANO (-)</option>
                  <option value="BAJA_PERDIDA">BAJA_PERDIDA (-)</option>
                  <option value="MANTENIMIENTO_SALIDA">MANTENIMIENTO_SALIDA</option>
                  <option value="MANTENIMIENTO_RETORNO">MANTENIMIENTO_RETORNO</option>
                </select>
              </div>
              <div className="field" style={{ marginBottom: 12 }}>
                <label>Cantidad</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={cantidad}
                  onChange={(e) => setCantidad(Number(e.target.value))}
                />
              </div>
              <div className="field" style={{ marginBottom: 14 }}>
                <label>Observación</label>
                <input required value={observacion} onChange={(e) => setObservacion(e.target.value)} />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-outline" onClick={() => setAdjustTarget(null)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Aplicar Movimiento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
