import { useSyncExternalStore } from 'react';

// Only an explicit backend decision is authoritative. Confidence bands are presentation hints.
const INITIAL = Object.freeze({ state: 'UNKNOWN', confidence: null, source: null, updatedAt: null, sessionId: null });
let snapshot = INITIAL;
const listeners = new Set();
const notify = () => listeners.forEach(fn => fn());
const subscribe = fn => { listeners.add(fn); return () => listeners.delete(fn); };
export const getSecurityResponse = () => snapshot;
export const useSecurityResponse = () => useSyncExternalStore(subscribe, () => snapshot, () => INITIAL);
export const resetSecurityResponse = () => { snapshot = INITIAL; notify(); };

function score(raw) {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return null;
  const value = raw >= 0 && raw <= 1 ? raw * 100 : raw;
  return value >= 0 && value <= 100 ? Math.round(value) : null;
}
export function bandForConfidence(value) {
  if (value === null) return 'UNKNOWN';
  return value >= 80 ? 'NORMAL' : value >= 50 ? 'WARNING' : 'SUSPICIOUS';
}
function backendState(data) {
  const input = data?.session_state ?? data?.security_state ?? data?.result?.session_state ?? data?.result?.security_state;
  const value = typeof input === 'string' ? input.trim().toUpperCase() : '';
  return ['UNKNOWN', 'NORMAL', 'WARNING', 'SUSPICIOUS', 'LOCKED'].includes(value) ? value : null;
}
// Strictly typed and named fields: never derive LOCKED from a confidence score or an HTTP success.
export function ingestSecurityResponse(data, { source = 'telemetry', sessionId = null } = {}) {
  if (!data || typeof data !== 'object') return;
  const raw = data.behavioral_confidence ?? data.confidence ?? data.result?.behavioral_confidence ?? data.result?.confidence;
  const confidence = score(raw);
  const authoritative = backendState(data);
  if (confidence === null && !authoritative) return;
  snapshot = {
    state: authoritative ?? 'UNKNOWN',
    confidence,
    source,
    updatedAt: new Date().toISOString(),
    sessionId: sessionId ?? data.session_id ?? null,
    behavioralStatus: data.behavioral_status ?? null,
  };
  notify();
}
