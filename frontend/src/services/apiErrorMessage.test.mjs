import assert from 'node:assert/strict';
import test from 'node:test';
import { apiErrorMessage } from './apiErrorMessage.js';

test('distinguishes authentication, connectivity and HTTP failures', () => {
  const http = (status, detail, url) => ({ response: { status, data: { detail } }, config: { url } });
  assert.match(apiErrorMessage(http(401, 'Invalid credentials', '/auth/login')), /Incorrect/);
  assert.match(apiErrorMessage(http(401, 'Session expired', '/auth/me')), /Session expir/);
  assert.match(apiErrorMessage(http(403)), /Access denied/);
  assert.match(apiErrorMessage(http(500)), /interne/);
  assert.match(apiErrorMessage(http(503)), /indisponible/);
  assert.match(apiErrorMessage({ backendUnavailable: true }), /Backend FastAPI/);
  assert.match(apiErrorMessage({ code: 'ERR_NETWORK' }), /Erreur réseau/);
  assert.match(apiErrorMessage({ code: 'ECONNABORTED' }), /connexion dépassé/);
});
