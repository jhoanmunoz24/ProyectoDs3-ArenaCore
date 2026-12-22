import { FormEvent, useEffect, useState } from 'react';
import { Building2, KeyRound, ShieldAlert, Users, Wrench } from 'lucide-react';
import { ApiError } from '../services/apiClient';
import {
  assignUserRoles,
  createAutorizacion,
  createCancha,
  createSede,
  createUser,
  fetchAutorizaciones,
  fetchCanchas,
  fetchJwks,
  fetchRoles,
  fetchSedes,
  fetchUsers,
  programarMantenimiento,
  resolveAutorizacion,
  updateCanchaEstado,
  updateUserStatus,
} from '../services/endpoints';
import {
  AutorizacionResponse,
  CanchaResponse,
  RoleResponse,
  SedeResponse,
  UserResponse,
} from '../types/api';
import { decodeJwtPayload, todayBogota } from '../utils/format';

interface Props {
  isAdmin: boolean;
  isOperatorOrAdmin: boolean;
  token: string;
}

export function AdminView({ isAdmin, isOperatorOrAdmin, token }: Props) {
  const [sedes, setSedes] = useState<SedeResponse[]>([]);
  const [canchas, setCanchas] = useState<CanchaResponse[]>([]);
  const [users, setUsers] = useState<UserResponse[]>([]);
  const [roles, setRoles] = useState<RoleResponse[]>([]);
  const [autorizaciones, setAutorizaciones] = useState<AutorizacionResponse[]>([]);
  const [jwksJson, setJwksJson] = useState<unknown>(null);

  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Sede / Cancha / Mantenimiento form states
  const [sedeNombre, setSedeNombre] = useState('');
  const [sedeDireccion, setSedeDireccion] = useState('');
  const [canchaSedeId, setCanchaSedeId] = useState('');
  const [canchaNombre, setCanchaNombre] = useState('');
  const [canchaTipo, setCanchaTipo] = useState<'FUTBOL_5' | 'FUTBOL_7' | 'FUTBOL_8' | 'FUTBOL_11'>('FUTBOL_5');
  const [canchaCapacidad, setCanchaCapacidad] = useState(10);

  const [mantCanchaId, setMantCanchaId] = useState('');
  const [mantFecha, setMantFecha] = useState(todayBogota());
  const [mantInicio, setMantInicio] = useState('14:00:00');
  const [mantFin, setMantFin] = useState('16:00:00');
  const [mantMotivo, setMantMotivo] = useState('Mantenimiento preventivo césped');

  // New user form
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPass, setNewUserPass] = useState('Clave1234!');
  const [newUserRole, setNewUserRole] = useState('OPERADOR_SEDE');

  // Authorization request form
  const [authTipo, setAuthTipo] = useState('CANCELACION_FUERA_PLAZO');
  const [authRefId, setAuthRefId] = useState('');
  const [authMotivo, setAuthMotivo] = useState('Solicitud excepcional por lluvia');

  const decodedClaims = decodeJwtPayload(token);

  async function loadAll() {
    setError(null);
    try {
      const [sList, cList] = await Promise.all([fetchSedes(), fetchCanchas()]);
      setSedes(sList);
      setCanchas(cList);
      if (sList.length > 0 && !canchaSedeId) setCanchaSedeId(sList[0].id);
      if (cList.length > 0 && !mantCanchaId) setMantCanchaId(cList[0].id);

      if (isOperatorOrAdmin) {
        const auts = await fetchAutorizaciones().catch(() => [] as AutorizacionResponse[]);
        setAutorizaciones(auts);
      }
      if (isAdmin) {
        const [uList, rList] = await Promise.all([
          fetchUsers().catch(() => [] as UserResponse[]),
          fetchRoles().catch(() => [] as RoleResponse[]),
        ]);
        setUsers(uList);
        setRoles(rList);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error cargando datos administrativos.');
    }
  }

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, isOperatorOrAdmin]);

  async function handleCreateSede(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const created = await createSede({ nombre: sedeNombre, direccion: sedeDireccion });
      setSedeNombre('');
      setSedeDireccion('');
      setNotice(`Sede "${created.nombre}" creada.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error creando sede.');
    }
  }

  async function handleCreateCancha(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const created = await createCancha({
        sedeId: canchaSedeId,
        nombre: canchaNombre,
        tipo: canchaTipo,
        capacidadJugadores: canchaCapacidad,
        superficie: 'Sintética FIFA Quality',
        tieneIluminacion: true,
      });
      setCanchaNombre('');
      setNotice(`Cancha "${created.nombre}" creada.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error creando cancha.');
    }
  }

  async function handleToggleCanchaEstado(c: CanchaResponse, estado: string) {
    setError(null);
    try {
      await updateCanchaEstado(c.id, estado);
      setNotice(`Estado de "${c.nombre}" cambiado a ${estado}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error actualizando estado de cancha.');
    }
  }

  async function handleMantenimiento(e: FormEvent) {
    e.preventDefault();
    if (!mantCanchaId) return;
    setError(null);
    try {
      const norm = (t: string) => (t.length === 5 ? `${t}:00` : t);
      await programarMantenimiento(mantCanchaId, {
        fecha: mantFecha,
        horaInicio: norm(mantInicio),
        horaFin: norm(mantFin),
        motivo: mantMotivo,
      });
      setNotice('Bloqueo por mantenimiento programado.');
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error programando mantenimiento.');
    }
  }

  async function handleCreateUser(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const created = await createUser({
        nombreCompleto: newUserName,
        email: newUserEmail,
        password: newUserPass,
        roles: [newUserRole],
      });
      setNewUserName('');
      setNewUserEmail('');
      setNotice(`Usuario ${created.email} creado con rol ${newUserRole}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error creando usuario.');
    }
  }

  async function handleToggleUser(u: UserResponse) {
    setError(null);
    try {
      await updateUserStatus(u.id, !u.activo);
      setNotice(`Usuario ${u.email} ${!u.activo ? 'activado' : 'desactivado'}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error cambiando estado de usuario.');
    }
  }

  async function handleQuickRole(u: UserResponse, roleName: string) {
    setError(null);
    try {
      await assignUserRoles(u.id, [roleName]);
      setNotice(`Rol de ${u.email} actualizado a ${roleName}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error asignando rol.');
    }
  }

  async function handleCreateAutorizacion(e: FormEvent) {
    e.preventDefault();
    if (!authRefId.trim()) return;
    setError(null);
    try {
      const created = await createAutorizacion({
        tipo: authTipo,
        referenciaExternaId: authRefId.trim(),
        motivo: authMotivo,
      });
      setNotice(`Autorización solicitada (${created.id}).`);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error solicitando autorización.');
    }
  }

  async function handleResolveAutorizacion(id: string, aprobar: boolean) {
    setError(null);
    try {
      const res = await resolveAutorizacion(
        id,
        aprobar,
        aprobar ? 'Aprobada desde consola administrativa' : 'Rechazada por administrador',
      );
      setNotice(`Autorización ${res.id.slice(0, 8)}... marcada como ${res.estado}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error resolviendo autorización.');
    }
  }

  async function handleLoadJwks() {
    setError(null);
    try {
      const res = await fetchJwks();
      setJwksJson(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo consultar JWKS.');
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

      {/* Sedes & Canchas */}
      <div className="grid-2">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Building2 size={17} color="#059669" /> Sedes y Canchas (`courts-service :8080`)
            </h3>
          </div>

          <div className="table-wrap" style={{ marginBottom: 14 }}>
            <table>
              <thead>
                <tr>
                  <th>Cancha</th>
                  <th>Tipo</th>
                  <th>Estado</th>
                  {isAdmin && <th>Cambiar</th>}
                </tr>
              </thead>
              <tbody>
                {canchas.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <strong>{c.nombre}</strong>
                      <div style={{ fontSize: 11.5, color: '#64748b' }}>
                        {sedes.find((s) => s.id === c.sedeId)?.nombre ?? 'Sede'}
                      </div>
                    </td>
                    <td>{c.tipo}</td>
                    <td>
                      <span
                        className={`badge ${
                          c.estadoOperativo === 'HABILITADA'
                            ? 'badge-green'
                            : c.estadoOperativo === 'MANTENIMIENTO'
                              ? 'badge-amber'
                              : 'badge-red'
                        }`}
                      >
                        {c.estadoOperativo}
                      </span>
                    </td>
                    {isAdmin && (
                      <td>
                        <select
                          value={c.estadoOperativo}
                          onChange={(e) => void handleToggleCanchaEstado(c, e.target.value)}
                          style={{ padding: '4px 6px', fontSize: 12, borderRadius: 6 }}
                        >
                          <option value="HABILITADA">HABILITADA</option>
                          <option value="MANTENIMIENTO">MANTENIMIENTO</option>
                          <option value="INACTIVA">INACTIVA</option>
                        </select>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {isAdmin && (
            <>
              <form onSubmit={handleCreateCancha} style={{ paddingTop: 10, borderTop: '1px solid #e2e8f0' }}>
                <h4 style={{ margin: '0 0 8px', fontSize: 13 }}>Crear Cancha</h4>
                <div className="form-row">
                  <div className="field">
                    <label>Sede</label>
                    <select value={canchaSedeId} onChange={(e) => setCanchaSedeId(e.target.value)}>
                      {sedes.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label>Nombre</label>
                    <input
                      required
                      value={canchaNombre}
                      onChange={(e) => setCanchaNombre(e.target.value)}
                      placeholder="Cancha 4 - F7"
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="field">
                    <label>Tipo</label>
                    <select
                      value={canchaTipo}
                      onChange={(e) =>
                        setCanchaTipo(e.target.value as 'FUTBOL_5' | 'FUTBOL_7' | 'FUTBOL_8' | 'FUTBOL_11')
                      }
                    >
                      <option value="FUTBOL_5">FUTBOL_5</option>
                      <option value="FUTBOL_7">FUTBOL_7</option>
                      <option value="FUTBOL_8">FUTBOL_8</option>
                      <option value="FUTBOL_11">FUTBOL_11</option>
                    </select>
                  </div>
                  <div className="field">
                    <label>Capacidad</label>
                    <input
                      type="number"
                      min={6}
                      value={canchaCapacidad}
                      onChange={(e) => setCanchaCapacidad(Number(e.target.value))}
                    />
                  </div>
                </div>
                <button type="submit" className="btn btn-primary btn-sm">
                  Crear Cancha
                </button>
              </form>

              <form onSubmit={handleCreateSede} style={{ marginTop: 14, paddingTop: 10, borderTop: '1px solid #e2e8f0' }}>
                <h4 style={{ margin: '0 0 8px', fontSize: 13 }}>Crear Sede</h4>
                <div className="form-row">
                  <div className="field">
                    <label>Nombre sede</label>
                    <input
                      required
                      value={sedeNombre}
                      onChange={(e) => setSedeNombre(e.target.value)}
                      placeholder="Sede Sur"
                    />
                  </div>
                  <div className="field">
                    <label>Dirección</label>
                    <input
                      required
                      value={sedeDireccion}
                      onChange={(e) => setSedeDireccion(e.target.value)}
                      placeholder="Cra 50 #12-30"
                    />
                  </div>
                </div>
                <button type="submit" className="btn btn-outline btn-sm">
                  Crear Sede
                </button>
              </form>
            </>
          )}
        </div>

        {/* Maintenance & Authorizations */}
        <div>
          {isOperatorOrAdmin && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  <Wrench size={17} color="#d97706" /> Programar Bloqueo por Mantenimiento (:8080)
                </h3>
              </div>
              <form onSubmit={handleMantenimiento}>
                <div className="form-row">
                  <div className="field">
                    <label>Cancha</label>
                    <select value={mantCanchaId} onChange={(e) => setMantCanchaId(e.target.value)}>
                      {canchas.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nombre}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="field">
                    <label>Fecha</label>
                    <input type="date" value={mantFecha} onChange={(e) => setMantFecha(e.target.value)} />
                  </div>
                </div>
                <div className="form-row">
                  <div className="field">
                    <label>Hora inicio (HH:mm:ss)</label>
                    <input value={mantInicio} onChange={(e) => setMantInicio(e.target.value)} />
                  </div>
                  <div className="field">
                    <label>Hora fin (HH:mm:ss)</label>
                    <input value={mantFin} onChange={(e) => setMantFin(e.target.value)} />
                  </div>
                </div>
                <div className="field" style={{ marginBottom: 10 }}>
                  <label>Motivo</label>
                  <input value={mantMotivo} onChange={(e) => setMantMotivo(e.target.value)} />
                </div>
                <button type="submit" className="btn btn-dark btn-sm">
                  Bloquear Franja
                </button>
              </form>
            </div>
          )}

          {isOperatorOrAdmin && (
            <div className="card">
              <div className="card-header">
                <h3 className="card-title">
                  <ShieldAlert size={17} color="#dc2626" /> Autorizaciones Excepcionales (`identity :8081`)
                </h3>
              </div>

              <form onSubmit={handleCreateAutorizacion} style={{ marginBottom: 12 }}>
                <div className="form-row">
                  <div className="field">
                    <label>Tipo</label>
                    <input value={authTipo} onChange={(e) => setAuthTipo(e.target.value)} />
                  </div>
                  <div className="field">
                    <label>UUID Referencia (ej. Reserva)</label>
                    <input
                      required
                      value={authRefId}
                      onChange={(e) => setAuthRefId(e.target.value)}
                      placeholder="UUID de reserva"
                    />
                  </div>
                </div>
                <div className="field" style={{ marginBottom: 8 }}>
                  <label>Motivo</label>
                  <input required value={authMotivo} onChange={(e) => setAuthMotivo(e.target.value)} />
                </div>
                <button type="submit" className="btn btn-outline btn-sm">
                  Solicitar Autorización
                </button>
              </form>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>ID / Motivo</th>
                      <th>Estado</th>
                      {isAdmin && <th>Decisión</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {autorizaciones.map((a) => (
                      <tr key={a.id}>
                        <td>
                          <div className="mono" style={{ fontSize: 11.5 }}>
                            {a.id}
                          </div>
                          <div style={{ fontSize: 12 }}>{a.motivo}</div>
                        </td>
                        <td>
                          <span
                            className={`badge ${
                              a.estado === 'APROBADA'
                                ? 'badge-green'
                                : a.estado === 'RECHAZADA'
                                  ? 'badge-red'
                                  : 'badge-amber'
                            }`}
                          >
                            {a.estado}
                          </span>
                        </td>
                        {isAdmin && (
                          <td>
                            {a.estado === 'PENDIENTE' && (
                              <div style={{ display: 'flex', gap: 6 }}>
                                <button
                                  className="btn btn-primary btn-sm"
                                  onClick={() => void handleResolveAutorizacion(a.id, true)}
                                >
                                  Aprobar
                                </button>
                                <button
                                  className="btn btn-danger btn-sm"
                                  onClick={() => void handleResolveAutorizacion(a.id, false)}
                                >
                                  Rechazar
                                </button>
                              </div>
                            )}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Users & Roles (Admin only) */}
      {isAdmin && (
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">
              <Users size={18} color="#2563eb" /> Usuarios y Roles RBAC (`identity-service :8081`)
            </h3>
          </div>

          <div className="grid-2">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Usuario</th>
                    <th>Roles</th>
                    <th>Estado</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td>
                        <strong>{u.nombreCompleto}</strong>
                        <div style={{ fontSize: 12, color: '#64748b' }}>{u.email}</div>
                      </td>
                      <td>
                        {u.roles.map((r) => (
                          <span key={r} className="badge badge-blue" style={{ marginRight: 4 }}>
                            {r}
                          </span>
                        ))}
                      </td>
                      <td>
                        <span className={`badge ${u.activo ? 'badge-green' : 'badge-red'}`}>
                          {u.activo ? 'ACTIVO' : 'INACTIVO'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button className="btn btn-outline btn-sm" onClick={() => void handleToggleUser(u)}>
                            {u.activo ? 'Desactivar' : 'Activar'}
                          </button>
                          <select
                            defaultValue={u.roles[0] ?? 'CLIENTE'}
                            onChange={(e) => void handleQuickRole(u, e.target.value)}
                            style={{ padding: '4px 6px', fontSize: 12, borderRadius: 6 }}
                          >
                            {(roles.length > 0
                              ? roles.map((r) => r.nombre)
                              : ['ADMINISTRADOR', 'OPERADOR_SEDE', 'CLIENTE']
                            ).map((rn) => (
                              <option key={rn} value={rn}>
                                {rn}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <form onSubmit={handleCreateUser}>
              <h4 style={{ marginTop: 0, fontSize: 13.5 }}>Crear Usuario</h4>
              <div className="form-row">
                <div className="field">
                  <label>Nombre completo</label>
                  <input
                    required
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    placeholder="Operador Turno Noche"
                  />
                </div>
                <div className="field">
                  <label>Email</label>
                  <input
                    type="email"
                    required
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    placeholder="turno@arenacore.local"
                  />
                </div>
              </div>
              <div className="form-row">
                <div className="field">
                  <label>Contraseña</label>
                  <input
                    required
                    value={newUserPass}
                    onChange={(e) => setNewUserPass(e.target.value)}
                  />
                </div>
                <div className="field">
                  <label>Rol</label>
                  <select value={newUserRole} onChange={(e) => setNewUserRole(e.target.value)}>
                    <option value="OPERADOR_SEDE">OPERADOR_SEDE</option>
                    <option value="ADMINISTRADOR">ADMINISTRADOR</option>
                    <option value="CLIENTE">CLIENTE</option>
                  </select>
                </div>
              </div>
              <button type="submit" className="btn btn-primary btn-sm">
                Crear Usuario
              </button>
            </form>
          </div>
        </div>
      )}

      {/* JWT & JWKS Inspector */}
      <div className="card">
        <div className="card-header">
          <h3 className="card-title">
            <KeyRound size={18} color="#7c3aed" /> Seguridad RS256: Claims del Token & Clave Pública JWKS
          </h3>
          <button className="btn btn-dark btn-sm" onClick={() => void handleLoadJwks()}>
            Consultar `/.well-known/jwks.json`
          </button>
        </div>
        <div className="grid-2">
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Payload Decodificado del JWT Actual</div>
            <pre
              className="mono"
              style={{
                background: '#0f172a',
                color: '#e2e8f0',
                padding: 12,
                borderRadius: 10,
                fontSize: 11.5,
                overflowX: 'auto',
                margin: 0,
              }}
            >
              {JSON.stringify(decodedClaims, null, 2)}
            </pre>
          </div>
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>
              Respuesta JWKS (`localhost:8081/.well-known/jwks.json`)
            </div>
            <pre
              className="mono"
              style={{
                background: '#0f172a',
                color: '#93c5fd',
                padding: 12,
                borderRadius: 10,
                fontSize: 11.5,
                overflowX: 'auto',
                margin: 0,
              }}
            >
              {jwksJson ? JSON.stringify(jwksJson, null, 2) : '// Pulsa "Consultar /.well-known/jwks.json" para inspeccionar la clave pública RS256'}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
