import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';

const configuredKey = process.env.TAXSAATHI_DATA_KEY;
if (process.env.NODE_ENV === 'production' && !configuredKey) {
  throw new Error('TAXSAATHI_DATA_KEY must be configured in production with at least 32 bytes of secret key material.');
}
if (configuredKey && configuredKey.length < 32) {
  throw new Error('TAXSAATHI_DATA_KEY must contain at least 32 characters.');
}
const key = configuredKey
  ? scryptSync(configuredKey, 'taxsaathi-ai-data-encryption-v1', 32)
  : scryptSync('local-development-only-key-do-not-use-in-production', 'taxsaathi-ai-data-encryption-v1', 32);

export function encryptJson(value) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  const plaintext = Buffer.from(JSON.stringify(value), 'utf8');
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  return JSON.stringify({ v: 1, iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), data: encrypted.toString('base64') });
}

export function decryptJson(envelope) {
  const parsed = JSON.parse(envelope);
  if (parsed.v !== 1 || !parsed.iv || !parsed.tag || !parsed.data) throw new Error('Unsupported encrypted data format.');
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(parsed.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(parsed.tag, 'base64'));
  const decrypted = Buffer.concat([decipher.update(Buffer.from(parsed.data, 'base64')), decipher.final()]);
  return JSON.parse(decrypted.toString('utf8'));
}
