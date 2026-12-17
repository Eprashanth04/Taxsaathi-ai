import test from 'node:test';
import assert from 'node:assert/strict';
import { encryptJson, decryptJson } from '../server/crypto.js';

test('financial JSON is encrypted and decrypts correctly', () => {
  const original = { taxableIncome: 1_200_000, taxYear: '2026-27' };
  const encrypted = encryptJson(original);
  assert.equal(encrypted.includes('taxableIncome'), false);
  assert.deepEqual(decryptJson(encrypted), original);
});

test('tampering with encrypted financial data is detected', () => {
  const encrypted = JSON.parse(encryptJson({ sensitive: 'example' }));
  encrypted.data = `${encrypted.data.slice(0, -2)}AA`;
  assert.throws(() => decryptJson(JSON.stringify(encrypted)));
});
