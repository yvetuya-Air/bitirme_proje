import axios from 'axios';
import { apiErrorMessage } from './apiErrorMessage.js';
export { apiErrorMessage } from './apiErrorMessage.js';
import { notify } from '../store/notifications';
export const apiBaseUrl = (import.meta.env.VITE_API_URL?.trim() || 'http://127.0.0.1:8001').replace(/\/+$/, '');
export const api = axios.create({
 baseURL: apiBaseUrl,
 timeout: 12000,
 headers: { 'Content-Type': 'application/json' },
});
let currentToken = null;
export function setAccessToken(token) { currentToken = token; }
api.interceptors.request.use(config => { if (currentToken && !config.skipAuth && !config.headers.Authorization) config.headers.Authorization = `Bearer ${currentToken}`; return config; });
api.interceptors.response.use(response => response, async error => {
 if (!error.response && error.code === 'ERR_NETWORK' && globalThis.navigator?.onLine !== false) {
  if (error.config?.url === '/health') error.backendUnavailable = true;
  else {
   try { await axios.get(apiBaseUrl + '/health', { timeout: 2000, validateStatus: () => true }); }
   catch { error.backendUnavailable = true; }
  }
 }
 if (error.response?.status === 401 && currentToken && error.config?.headers?.Authorization === `Bearer ${currentToken}`) {
  window.dispatchEvent(new CustomEvent('bg-session-invalid', { detail: { token: currentToken, message: apiErrorMessage(error) } }));
 }
 // Ne jamais supposer qu'un code HTTP 200 signifie identité vérifiée.
 if (!error.config?.silent) notify('error', apiErrorMessage(error));
 return Promise.reject(error);
});
export const getDashboardSummary = () => api.get('/dashboard/summary').then(({data}) => data);
export const getAuditLogs = (params={}) => api.get('/audit-logs/', {params}).then(({data}) => data);
export const getBehaviorSummary = id => api.get(`/telemetry/sessions/${encodeURIComponent(id)}/summary`).then(({data}) => data);
export const getHealth = () => api.get('/health', { skipAuth: true, silent: true, timeout: 3000 }).then(({data}) => data);
export const getProjects = () => api.get('/projects/').then(({data}) => data);
export const createProject = payload => api.post('/projects/', payload).then(({data}) => data);
export const voteProject = payload => api.post('/projects/vote', payload).then(({data}) => data);
export const verifyLiveness = payload => api.post('/auth/verify-interactive-liveness', payload).then(({data}) => data);
export const sendTelemetry = payload => api.post('/security/process-telemetry', payload).then(({data}) => data);
export default api;

// Authentification réelle : login, inscription et session JWT.
export const registerUser = payload => api.post('/auth/register', payload, { skipAuth: true }).then(({data}) => data);
export const loginUser = payload => api.post('/auth/login', payload, { skipAuth: true }).then(({data}) => data);
export const getCurrentUser = token => api.get('/auth/me', {headers:{Authorization:`Bearer ${token}`}}).then(({data}) => data);
export const logoutUser = token => api.post('/auth/logout', {}, {headers:{Authorization:`Bearer ${token}`}}).then(({data}) => data);
