import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Terminal, Trash2 } from 'lucide-react';
import { ApiTraceEntry } from '../types/api';

interface Props {
  traces: ApiTraceEntry[];
  onClear: () => void;
}

export const ApiInspectorDrawer: React.FC<Props> = ({ traces, onClear }) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="inspector-bar">
      <div className="inspector-header" onClick={() => setOpen(!open)}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Terminal size={15} color="#10b981" />
          <span>Inspector de Comunicación entre Microservicios en Vivo ({traces.length} peticiones)</span>
          {traces[0] && (
            <span className="mono" style={{ fontSize: 11.5, color: '#94a3b8' }}>
              Última: [{traces[0].service}] {traces[0].method} → HTTP {traces[0].status} ({traces[0].durationMs}ms)
            </span>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {traces.length > 0 && (
            <button
              type="button"
              className="btn btn-sm btn-outline"
              style={{ background: 'transparent', color: '#cbd5e1', borderColor: '#334155' }}
              onClick={(e) => {
                e.stopPropagation();
                onClear();
              }}
            >
              <Trash2 size={12} /> Limpiar
            </button>
          )}
          {open ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
        </div>
      </div>

      {open && (
        <div className="inspector-body">
          {traces.length === 0 ? (
            <div style={{ padding: 12, color: '#94a3b8', fontSize: 12.5 }}>
              Ejecuta cualquier acción en la interfaz para ver en tiempo real qué microservicio responde, su Idempotency-Key y el JSON devuelto.
            </div>
          ) : (
            traces.map((t) => {
              const ok = typeof t.status === 'number' && t.status >= 200 && t.status < 300;
              return (
                <div key={t.id} className="trace-row">
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <span className="mono" style={{ color: '#94a3b8' }}>{t.timestamp}</span>
                    <span className="badge badge-purple">{t.service}</span>
                    <span className="mono" style={{ fontWeight: 700 }}>{t.method}</span>
                    <span className="mono" style={{ color: '#e2e8f0' }}>{t.url}</span>
                    <span className={`badge ${ok ? 'badge-green' : 'badge-red'}`}>HTTP {t.status}</span>
                    <span className="mono" style={{ color: '#94a3b8' }}>{t.durationMs} ms</span>
                    {t.idempotencyKey && (
                      <span className="mono" style={{ color: '#34d399', fontSize: 11 }}>
                        Idempotency-Key: {t.idempotencyKey}
                      </span>
                    )}
                  </div>
                  {(t.requestPayload !== undefined || t.responsePayload !== undefined) && (
                    <details style={{ marginTop: 4 }}>
                      <summary style={{ cursor: 'pointer', color: '#94a3b8', fontSize: 11 }}>Ver JSON request/response</summary>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 4 }}>
                        <pre className="mono" style={{ margin: 0, background: '#1e293b', padding: 8, borderRadius: 6, overflow: 'auto', maxHeight: 130, fontSize: 11 }}>
                          {t.requestPayload !== undefined ? JSON.stringify(t.requestPayload, null, 2) : 'Sin body'}
                        </pre>
                        <pre className="mono" style={{ margin: 0, background: '#1e293b', padding: 8, borderRadius: 6, overflow: 'auto', maxHeight: 130, fontSize: 11 }}>
                          {JSON.stringify(t.responsePayload, null, 2)}
                        </pre>
                      </div>
                    </details>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
