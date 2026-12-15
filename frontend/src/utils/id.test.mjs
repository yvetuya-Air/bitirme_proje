import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
import { createId } from './id.js';
test('uses native UUID when supported', () => {
  assert.equal(createId({ randomUUID: () => 'native-id' }), 'native-id');
});
test('creates distinct v4 UUIDs without randomUUID', () => {
  const fallback = { getRandomValues: bytes => webcrypto.getRandomValues(bytes) };
  const ids = Array.from({length: 100}, () => createId(fallback));
  assert.equal(new Set(ids).size, 100);
  for (const id of ids) assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
});
