import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { randomBytes, scryptSync } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { encryptJson, decryptJson } from './crypto.js';

const databasePath = process.env.TAXSAATHI_DB_PATH
  ? resolve(process.env.TAXSAATHI_DB_PATH)
  : fileURLToPath(new URL('./storage/taxsaathi.db', import.meta.url));
mkdirSync(dirname(databasePath), { recursive: true });

export const db = new DatabaseSync(databasePath);
db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS profiles (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    data_json TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS consents (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    purpose TEXT NOT NULL,
    granted INTEGER NOT NULL,
    notice_version TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (user_id, purpose)
  );
  CREATE TABLE IF NOT EXISTS history_snapshots (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tax_year TEXT NOT NULL,
    snapshot_json TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS document_checklist (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    item_key TEXT NOT NULL,
    tax_year TEXT NOT NULL,
    completed INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (user_id, item_key, tax_year)
  );
`);

const defaultProfile = {
  taxpayerType: 'salaried',
  residency: 'resident',
  age: 28,
  taxYear: '2026-27',
  salaryIncome: 1275000,
  businessProfit: 0,
  interestIncome: 12000,
  otherIncome: 0,
  specialRateIncome: 0,
  tds: 25000,
  advanceTax: 0,
  selfAssessmentTax: 0,
};

const demo = db.prepare('SELECT id FROM users WHERE email = ?').get('demo@taxsaathi.ai');
if (!demo) {
  const id = randomBytes(16).toString('hex');
  const salt = randomBytes(16).toString('hex');
  const password = scryptSync('Demo@12345', salt, 64).toString('hex');
  const passwordHash = `${salt}:${password}`;
  db.prepare('INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)')
    .run(id, 'demo@taxsaathi.ai', passwordHash, new Date().toISOString());
  db.prepare('INSERT INTO profiles (user_id, data_json, updated_at) VALUES (?, ?, ?)')
    .run(id, encryptJson(defaultProfile), new Date().toISOString());
}

export function getProfile(userId) {
  const row = db.prepare('SELECT data_json FROM profiles WHERE user_id = ?').get(userId);
  return row ? decryptJson(row.data_json) : { ...defaultProfile, salaryIncome: 0, interestIncome: 0, tds: 0 };
}

export function saveProfile(userId, profile) {
  db.prepare(`INSERT INTO profiles (user_id, data_json, updated_at) VALUES (?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET data_json = excluded.data_json, updated_at = excluded.updated_at`)
    .run(userId, encryptJson(profile), new Date().toISOString());
}

export function hasHistoryConsent(userId) {
  const row = db.prepare(`SELECT granted FROM consents WHERE user_id = ? AND purpose = ?`)
    .get(userId, 'historical_financial_data');
  return Boolean(row?.granted);
}
