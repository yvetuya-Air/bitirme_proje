import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sessionBadge } from './sessionBadge.js';

test('login alone reports authentication without claiming behavioral verification', () => {
  assert.deepEqual(sessionBadge({ id: 1 }, 'UNKNOWN'), { label: 'Signed in', tone: 'authenticated' });
  assert.equal(sessionBadge({ id: 1 }, 'UNAVAILABLE').label, 'Signed in');
});
test('explicit backend states drive the badge', () => {
  const user = { id: 1 };
  assert.deepEqual(sessionBadge(user, 'NORMAL'), { label: 'Behavior normal', tone: 'success' });
  assert.equal(sessionBadge(user, 'WARNING').label, 'Security warning');
  assert.equal(sessionBadge(user, 'SUSPICIOUS').label, 'Verification required');
  assert.deepEqual(sessionBadge(user, 'LOCKED'), { label: 'Session locked', tone: 'danger' });
});
test('signed-out users never inherit a verified badge', () => {
  assert.deepEqual(sessionBadge(null, 'NORMAL'), { label: 'Signed out', tone: 'neutral' });
});
