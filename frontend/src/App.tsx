import { useEffect, useState } from 'react';
import {
  CalendarDays,
  CreditCard,
  Flag,
  LogOut,
  Package,
  RefreshCw,
  Settings,
  Vault,
} from 'lucide-react';
import { AdminView } from './components/AdminView';
import { AgendaReservasView } from './components/AgendaReservasView';
import { ApiInspectorDrawer } from './components/ApiInspectorDrawer';
import { BillingView } from './components/BillingView';
import { EquipmentView } from './components/EquipmentView';
import { LoginView } from './components/LoginView';
import { PartidosFlowView } from './components/PartidosFlowView';
import { setAuthToken, subscribeApiTrace } from './services/apiClient';
import { checkAllServicesHealth } from './services/endpoints';
import { ApiTraceEntry, AuthResponse, ServiceHealth, UserResponse } from './types/api';

type TabKey = 'agenda' | 'partidos' | 'equipment' | 'billing' | 'admin';

const AUTH_STORAGE_KEY = 'arenacore_auth';
const CAJA_STORAGE_KEY = 'arenacore_caja_sesion_id';

interface StoredAuth {
  accessToken: string;
  user: UserResponse;
}

function loadStoredAuth(): StoredAuth | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredAuth;
    if (parsed?.accessToken && parsed?.user) {
      setAuthToken(parsed.accessToken);
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export function App() {
  const [auth, setAuth] = useState<StoredAuth | null>(() => loadStoredAuth());
  const [activeTab, setActiveTab] = useState<TabKey>('agenda');
  const [selectedPartidoId, setSelectedPartidoId] = useState<string | null>(null);
  const [activeCajaSesionId, setActiveCajaSesionId] = useState<string | null>(() =>
    localStorage.getItem(CAJA_STORAGE_KEY),
  );
  const [traces, setTraces] = useState<ApiTraceEntry[]>([]);
  const [health, setHealth] = useState<ServiceHealth[]>([
    { key: 'identity', name: 'Identity Service', port: 8081, status: 'CHECKING' },
    { key: 'courts', name: 'Courts Service', port: 8080, status: 'CHECKING' },
    { key: 'equipment', name: 'Equipment Service', port: 8082, status: 'CHECKING' },
    { key: 'billing', name: 'Billing Service', port: 8083, status: 'CHECKING' },
  ]);

  async function refreshHealth() {
    const results = await checkAllServicesHealth();
    setHealth(results);
  }

  useEffect(() => {
    void refreshHealth();
    const unsub = subscribeApiTrace((entry) => {
      setTraces((prev) => [entry, ...prev].slice(0, 60));
    });
    return unsub;
  }, []);

  function handleAuthenticated(res: AuthResponse) {
    const stored: StoredAuth = { accessToken: res.accessToken, user: res.user };
    setAuthToken(res.accessToken);
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(stored));
    setAuth(stored);
  }

  function handleLogout() {
    setAuthToken(null);
    localStorage.removeItem(AUTH_STORAGE_KEY);
    setAuth(null);
  }

  function handleCajaChanged(id: string | null) {
    setActiveCajaSesionId(id);
    if (id) {
      localStorage.setItem(CAJA_STORAGE_KEY, id);
    } else {
      localStorage.removeItem(CAJA_STORAGE_KEY);
    }
  }

  function handleGoToPartidos(sesionId?: string) {
    if (sesionId) setSelectedPartidoId(sesionId);
    setActiveTab('partidos');
  }

  if (!auth) {
    return (
      <>
        <LoginView health={health} onRefreshHealth={() => void refreshHealth()} onAuthenticated={handleAuthenticated} />
        <ApiInspectorDrawer traces={traces} onClear={() => setTraces([])} />
      </>
    );
  }

  const roles = auth.user.roles ?? [];
  const isAdmin = roles.includes('ADMINISTRADOR');
  const isOperatorOrAdmin = isAdmin || roles.includes('OPERADOR_SEDE');

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-logo">AC</div>
          <div>
            <h1>ArenaCore · GolFlow</h1>
            <p>Consola Gráfica de Flujo Completo (4 Microservicios)</p>
          </div>
        </div>

        <div className="health-bar">
          {health.map((s) => (
            <span key={s.key} className="health-pill" title={`${s.name} (:${s.port})`}>
              <span
                className={`dot ${
                  s.status === 'UP' ? 'dot-up' : s.status === 'DOWN' ? 'dot-down' : 'dot-checking'
                }`}
              />
              {s.key}:{s.port}
            </span>
          ))}
          <button
            className="btn btn-outline btn-sm"
            style={{ background: 'rgba(255,255,255,0.08)', color: '#fff', borderColor: 'rgba(255,255,255,0.2)' }}
            onClick={() => void refreshHealth()}
            title="Refrescar estado de los 4 microservicios"
          >
            <RefreshCw size={13} />
          </button>
        </div>

        <div className="user-chip">
          {activeCajaSesionId && (
            <span className="badge badge-amber" title={activeCajaSesionId}>
              <Vault size={12} /> Caja Abierta
            </span>
          )}
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontWeight: 700 }}>{auth.user.nombreCompleto}</div>
            <div style={{ fontSize: 11, color: '#94a3b8' }}>{roles.join(', ')}</div>
          </div>
          <button
            className="btn btn-outline btn-sm"
            style={{ background: 'rgba(255,255,255,0.1)', color: '#fff', borderColor: 'rgba(255,255,255,0.2)' }}
            onClick={handleLogout}
          >
            <LogOut size={13} /> Salir
          </button>
        </div>
      </header>

      <nav className="nav-tabs">
        <button
          className={`nav-tab ${activeTab === 'agenda' ? 'active' : ''}`}
          onClick={() => setActiveTab('agenda')}
        >
          <CalendarDays size={16} /> Agenda y Reservas
        </button>
        <button
          className={`nav-tab ${activeTab === 'partidos' ? 'active' : ''}`}
          onClick={() => setActiveTab('partidos')}
        >
          <Flag size={16} /> Flujo del Partido (6 Pasos)
        </button>
        <button
          className={`nav-tab ${activeTab === 'equipment' ? 'active' : ''}`}
          onClick={() => setActiveTab('equipment')}
        >
          <Package size={16} /> Implementos y Kardex
        </button>
        <button
          className={`nav-tab ${activeTab === 'billing' ? 'active' : ''}`}
          onClick={() => setActiveTab('billing')}
        >
          <CreditCard size={16} /> Caja y Tarifas
        </button>
        <button
          className={`nav-tab ${activeTab === 'admin' ? 'active' : ''}`}
          onClick={() => setActiveTab('admin')}
        >
          <Settings size={16} /> Administración y JWT
        </button>
      </nav>

      <main className="main-content">
        {activeTab === 'agenda' && (
          <AgendaReservasView isOperatorOrAdmin={isOperatorOrAdmin} onGoToPartidos={handleGoToPartidos} />
        )}
        {activeTab === 'partidos' && (
          <PartidosFlowView
            initialSesionId={selectedPartidoId}
            isOperatorOrAdmin={isOperatorOrAdmin}
            activeCajaSesionId={activeCajaSesionId}
            onCajaOpened={(id) => handleCajaChanged(id)}
          />
        )}
        {activeTab === 'equipment' && <EquipmentView isAdmin={isAdmin} />}
        {activeTab === 'billing' && (
          <BillingView
            isAdmin={isAdmin}
            isOperatorOrAdmin={isOperatorOrAdmin}
            activeCajaSesionId={activeCajaSesionId}
            onCajaChanged={handleCajaChanged}
          />
        )}
        {activeTab === 'admin' && (
          <AdminView isAdmin={isAdmin} isOperatorOrAdmin={isOperatorOrAdmin} token={auth.accessToken} />
        )}
      </main>

      <ApiInspectorDrawer traces={traces} onClear={() => setTraces([])} />
    </div>
  );
}
