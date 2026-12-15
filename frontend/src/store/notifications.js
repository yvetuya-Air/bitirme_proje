import { createId } from '../utils/id.js';
const listeners = new Set();
export function notify(type, message) {
 const item = {id: createId(), type, message};
 listeners.forEach(listener => listener(item));
}
export function subscribeNotifications(listener) {
 listeners.add(listener);
 return () => listeners.delete(listener);
}
