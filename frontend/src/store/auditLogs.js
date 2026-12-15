import { createId } from '../utils/id.js';
import { useSyncExternalStore } from 'react';

// Journal temporaire du navigateur : uniquement les opérations observées.
// Aucun caractère frappé, coordonnée de souris ou identifiant secret ici.
const MAX_LOGS = 500;
let records = [];
const subscribers = new Set();
const subscribe = cb => { subscribers.add(cb); return () => subscribers.delete(cb); };
const getSnapshot = () => records;
export function useAuditLogs() { return useSyncExternalStore(subscribe, getSnapshot, getSnapshot); }
export function addAuditLog({ event, type = 'Security', status = 'Info', sessionId = null }) {
  const allowed = ['Keyboard', 'Mouse', 'Security', 'Authentication'];
  const entry = {
    id: createId(), timestamp: new Date().toISOString(),
    event: String(event).slice(0, 120),
    type: allowed.includes(type) ? type : 'Security',
    device: 'Browser', riskLevel: null, confidence: null,
    status, sessionId,
  };
  records = [entry, ...records].slice(0, MAX_LOGS);
  subscribers.forEach(cb => cb());
}
