import { api } from './api';

export const getPilotProgress = () => api.get('/research/pilot').then(response => response.data);
export const getParticipation = () => api.get('/research/participation').then(response => response.data);
export const acceptResearchConsent = version => api.post('/research/consent', {
  accepted: true, version,
}).then(response => response.data);
export const openResearchSession = () => api.post('/research/sessions').then(response => response.data);
export const completeResearchSession = id => api.post(`/research/sessions/${id}/complete`).then(response => response.data);
export const withdrawResearchConsent = () => api.delete('/research/participation');
export const getResearchEvaluation = split => api.get(`/research/evaluation/${split}`).then(response => response.data);

export function sendResearchMeasures(payload) {
  return api.post('/research/telemetry', {
    session_id: payload.session_id,
    batch_id: payload.batch_id,
    keyboard_events: payload.keyboard_events.map(({ dwell_time, flight_time }) => ({ dwell_time, flight_time })),
    mouse_events: payload.mouse_events.map(({ speed }) => ({ speed })),
  }).then(response => response.data);
}
