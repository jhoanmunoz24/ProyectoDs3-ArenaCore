import React, { useState } from 'react';
import { ShieldCheck, UserPlus, LogIn, RefreshCw } from 'lucide-react';
import { AuthResponse, ServiceHealth } from '../types/api';
import { login, registerClient } from '../services/endpoints';
import { ApiError } from '../services/apiClient';

interface Props {
  health: ServiceHealth[];
  onRefreshHealth: () => void;
  onAuthenticated: (auth: AuthResponse) => void;
}

export const LoginView: React.FC<Props> = ({ health, onRefreshHealth, onAuthenticated }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('operador@arenacore.local');
  const [password, setPassword] = useState('Operador1234!');
  const [nombreCompleto, setNombreCompleto] = useState('');
  const [telefono, setTelefono] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res =
        mode === 'login'
          ? await login(email, password)
          : await registerClient({ nombreCompleto, email, telefono, password });
      onAuthenticated(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error de conexión con Identity Service');
    } finally {
      setLoading(false);
    }
  }

  async function quickLogin(presetEmail: string, presetPass: string) {
    setEmail(presetEmail);
    setPassword(presetPass);
    setError(null);
    setLoading(true);
    try {
      const res = await login(presetEmail, presetPass);
      onAuthenticated(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Error de conexión');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-shell">
      <div className="login-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
          <div className="brand-logo" style={{ width: 44, height: 44, fontSize: 18 }}>AC</div>
          <div>
            <h1 style={{ margin: 0, fontSize: 21 }}>ArenaCore (GolFlow)</h1>
            <p style={{ margin: 0, fontSize: 12.5, color: '#64748b' }}>
              Sistema de Gestión de Canchas Sintéticas · 4 Microservicios
            </p>
          </div>
        </div>

        <div
          style={{
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: 10,
            padding: 10,
            marginBottom: 16,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <span style={{ fontSize: 11.5, fontWeight: 700, color: '#475569' }}>
              ESTADO MICROSERVICIOS (DOCKER)
            </span>
            <button type="button" className="btn btn-outline btn-sm" onClick={onRefreshHealth}>
              <RefreshCw size={12} /> Verificar
            </button>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            {health.map((h) => (
              <div
                key={h.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 12,
                  background: '#fff',
                  padding: '5px 8px',
                  borderRadius: 6,
                  border: '1px solid #e2e8f0',
                }}
              >
                <span className={`dot ${h.status === 'UP' ? 'dot-up' : h.status === 'DOWN' ? 'dot-down' : 'dot-checking'}`} />
                <span style={{ fontWeight: 600 }}>{h.name.replace(' Service', '')}</span>
                <span className="mono" style={{ marginLeft: 'auto', color: '#64748b' }}>:{h.port}</span>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
          <button
            type="button"
            className={`btn ${mode === 'login' ? 'btn-dark' : 'btn-outline'}`}
            style={{ flex: 1 }}
            onClick={() => setMode('login')}
          >
            <LogIn size={15} /> Iniciar Sesión
          </button>
          <button
            type="button"
            className={`btn ${mode === 'register' ? 'btn-dark' : 'btn-outline'}`}
            style={{ flex: 1 }}
            onClick={() => setMode('register')}
          >
            <UserPlus size={15} /> Registrar Cliente
          </button>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <div className="form-row">
              <div className="field">
                <label>Nombre completo</label>
                <input
                  required
                  value={nombreCompleto}
                  onChange={(e) => setNombreCompleto(e.target.value)}
                  placeholder="Carlos Valderrama"
                />
              </div>
              <div className="field">
                <label>Teléfono</label>
                <input
                  value={telefono}
                  onChange={(e) => setTelefono(e.target.value)}
                  placeholder="3001112233"
                />
              </div>
            </div>
          )}

          <div className="field" style={{ marginBottom: 10 }}>
            <label>Correo electrónico</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="usuario@arenacore.local"
            />
          </div>

          <div className="field" style={{ marginBottom: 14 }}>
            <label>Contraseña</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            <ShieldCheck size={16} />
            {loading ? 'Autenticando contra Identity (:8081)...' : mode === 'login' ? 'Ingresar con JWT RS256' : 'Crear cuenta de Cliente'}
          </button>
        </form>

        {mode === 'login' && (
          <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid #e2e8f0' }}>
            <div style={{ fontSize: 11.5, fontWeight: 700, color: '#64748b', marginBottom: 8 }}>
              ACCESO RÁPIDO PARA DEMOSTRACIÓN:
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ flex: 1 }}
                disabled={loading}
                onClick={() => quickLogin('operador@arenacore.local', 'Operador1234!')}
              >
                Operador (Recepción)
              </button>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ flex: 1 }}
                disabled={loading}
                onClick={() => quickLogin('admin@arenacore.local', 'Admin1234!')}
              >
                Administrador Total
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
