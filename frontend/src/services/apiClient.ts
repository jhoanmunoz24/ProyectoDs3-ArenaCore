import { ApiTraceEntry, MicroserviceKey } from '../types/api';

export const SERVICE_URLS: Record<MicroserviceKey, string> = {
  identity: import.meta.env.VITE_IDENTITY_URL ?? 'http://localhost:8081',
  courts: import.meta.env.VITE_COURTS_URL ?? 'http://localhost:8080',
  equipment: import.meta.env.VITE_EQUIPMENT_URL ?? 'http://localhost:8082',
  billing: import.meta.env.VITE_BILLING_URL ?? 'http://localhost:8083',
};

export class ApiError extends Error {
  status: number;
  payload: unknown;

  constructor(status: number, message: string, payload?: unknown) {
    super(message);
    this.status = status;
    this.payload = payload;
  }
}

type TraceListener = (entry: ApiTraceEntry) => void;
const traceListeners = new Set<TraceListener>();
let authToken: string | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
}

export function subscribeApiTrace(listener: TraceListener): () => void {
  traceListeners.add(listener);
  return () => traceListeners.delete(listener);
}

function emitTrace(entry: ApiTraceEntry): void {
  traceListeners.forEach((fn) => fn(entry));
}

export function newIdempotencyKey(prefix = 'ui'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  idempotencyKey?: string;
  skipAuth?: boolean;
  silentTrace?: boolean;
}

export async function apiRequest<T>(
  service: MicroserviceKey,
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = 'GET', body, idempotencyKey, skipAuth = false, silentTrace = false } = options;
  const baseUrl = SERVICE_URLS[service].replace(/\/$/, '');
  const fullUrl = `${baseUrl}${path}`;
  const headers: Record<string, string> = {};

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (!skipAuth && authToken) {
    headers['Authorization'] = `Bearer ${authToken}`;
  }
  if (idempotencyKey) {
    headers['Idempotency-Key'] = idempotencyKey;
  }

  const startedAt = performance.now();
  try {
    const response = await fetch(fullUrl, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const text = await response.text();
    let parsed: unknown = null;
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = text;
      }
    }

    const durationMs = Math.round(performance.now() - startedAt);
    if (!silentTrace) {
      emitTrace({
        id: newIdempotencyKey('trace'),
        timestamp: new Date().toLocaleTimeString('es-CO'),
        service,
        method,
        url: fullUrl,
        status: response.status,
        durationMs,
        idempotencyKey,
        requestPayload: body,
        responsePayload: parsed,
      });
    }

    if (!response.ok) {
      let msg = `Error HTTP ${response.status}`;
      if (
        parsed &&
        typeof parsed === 'object' &&
        'message' in parsed &&
        (parsed as { message?: unknown }).message
      ) {
        msg = String((parsed as { message?: unknown }).message);
      } else if (
        parsed &&
        typeof parsed === 'object' &&
        'error' in parsed &&
        (parsed as { error?: unknown }).error
      ) {
        msg = String((parsed as { error?: unknown }).error);
      }
      throw new ApiError(response.status, msg, parsed);
    }

    return parsed as T;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    const durationMs = Math.round(performance.now() - startedAt);
    if (!silentTrace) {
      emitTrace({
        id: newIdempotencyKey('trace'),
        timestamp: new Date().toLocaleTimeString('es-CO'),
        service,
        method,
        url: fullUrl,
        status: 'NET_ERR',
        durationMs,
        idempotencyKey,
        requestPayload: body,
        responsePayload: err instanceof Error ? err.message : 'Error de red',
      });
    }
    throw new ApiError(0, `No se pudo conectar con ${service} (${baseUrl}). Verifica que Docker esté corriendo.`);
  }
}
