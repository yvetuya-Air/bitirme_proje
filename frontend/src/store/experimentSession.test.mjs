import test from 'node:test';
import assert from 'node:assert/strict';
import { getExperimentSession, newExperimentSession } from './experimentSession.js';
test('keyboard and mouse can reuse the same session for one user, isolated from other users', () => {
 const map = new Map();
 globalThis.sessionStorage = {getItem: k => map.get(k) ?? null, setItem: (k,v) => map.set(k,v)};
 const a = getExperimentSession(7);
 assert.equal(getExperimentSession(7),a);
 assert.notEqual(getExperimentSession(8),a);
 const b = newExperimentSession(7);
 assert.notEqual(b,a);
 assert.equal(getExperimentSession(7),b);
});
