import { createId } from '../utils/id.js';
// Public, non-secret experiment identifier; scope to signed-in user and current browser tab.
const keyFor = (userId) => `bg_experiment_${userId ?? 'unknown'}`;
export function getExperimentSession(userId) {
  const key = keyFor(userId);
  let id = sessionStorage.getItem(key);
  if (!id) { id = createId(); sessionStorage.setItem(key, id); }
  return id;
}
export function newExperimentSession(userId) {
  const id = createId();
  sessionStorage.setItem(keyFor(userId), id);
  return id;
}
