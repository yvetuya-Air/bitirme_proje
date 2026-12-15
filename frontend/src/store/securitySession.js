// État temporaire partagé entre la page Behavioral Security et le Dashboard.
// Aucun événement brut ni contenu de frappe n'est conservé ici.
import { useSyncExternalStore } from 'react';

const empty = Object.freeze({
  sessionId: null, phase: 'idle', startedAt: null, endedAt: null,
  keyboardCount: 0, mouseCount: 0, keyboardPresses: 0, mouseMoves: 0,
  clicks: 0, typingSpeed: null, typingRhythm: null,
  mouseSpeed: null, mouseDistance: 0, lastEventAt: null,
  keyboardActivity: [], mouseActivity: [],
});
let snapshot = empty;
const listeners = new Set();
export function publishSecuritySession(patch) {
  snapshot = { ...snapshot, ...patch };
  listeners.forEach(listener => listener());
}
export function clearSecuritySession() {
  snapshot = empty;
  listeners.forEach(listener => listener());
}
function subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); }
function getSnapshot() { return snapshot; }
export function useSecuritySession() { return useSyncExternalStore(subscribe, getSnapshot, () => empty); }
