export function apiErrorMessage(error) {
 if (!error?.response) {
  if (error?.code === 'ECONNABORTED') return 'Délai de connexion dépassé.';
  if (globalThis.navigator?.onLine === false) return 'Connexion réseau hors ligne.';
  if (error?.backendUnavailable) return 'Backend FastAPI indisponible. Vérifiez son démarrage et la configuration CORS.';
  return 'Erreur réseau pendant la requête.';
 }
 const status = error.response.status;
 if (status === 400) return 'Invalid data.';
 if (status === 409 && error.response.data?.detail === 'Username already exists') return 'Username already exists. Choose another username.';
 if (status === 422) return 'Validation error.';
 if (status === 503) return 'Backend temporairement indisponible.';
 if (status >= 500) return 'Erreur interne du serveur.';
 if (status === 401 && error.config?.url === '/auth/login') return 'Incorrect username or password. If you do not have an account, create one first.';
 if (status === 401 && error.response.data?.detail === 'Session expired') return 'Session expirée. Reconnectez-vous.';
 if (status === 401) return 'Session invalide. Connectez-vous.';
 if (status === 403) return 'Access denied.';
 if (status === 404) return 'Endpoint not found.';
 return `Request failed (HTTP ${status}).`;
}
