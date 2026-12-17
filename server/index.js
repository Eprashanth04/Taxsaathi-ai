import express from 'express';
import helmet from 'helmet';
import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, getProfile, saveProfile, hasHistoryConsent } from './database.js';
import { calculateTax, RULESETS } from './engine/taxEngine.js';
import { getBenefitCandidates } from './engine/benefits.js';
import { encryptJson, decryptJson } from './crypto.js';

const app = express();
const PORT = Number(process.env.PORT || 4000);
const isProduction = process.env.NODE_ENV === 'production';
const thisDir = dirname(fileURLToPath(import.meta.url));

app.disable('x-powered-by');
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'same-site' },
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      imgSrc: ["'self'", 'data:', 'blob:'],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"],
    },
  },
}));
app.use(express.json({ limit: '100kb' }));

const cookieName = 'taxsaathi_session';
const sessionDurationSeconds = 60 * 60 * 12;
const hashToken = (token) => createHash('sha256').update(token).digest('hex');
const nowIso = () => new Date().toISOString();
const parseCookies = (header = '') => Object.fromEntries(header.split(';').map((part) => {
  const index = part.indexOf('=');
  if (index < 0) return ['', ''];
  return [part.slice(0, index).trim(), decodeURIComponent(part.slice(index + 1).trim())];
}).filter(([key]) => key));

function setSessionCookie(res, token) {
  const secure = isProduction ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${cookieName}=${encodeURIComponent(token)}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${sessionDurationSeconds}${secure}`);
}
function clearSessionCookie(res) {
  const secure = isProduction ? '; Secure' : '';
  res.setHeader('Set-Cookie', `${cookieName}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${secure}`);
}

function attachUser(req, _res, next) {
  const token = parseCookies(req.headers.cookie || '')[cookieName];
  if (token) {
    const session = db.prepare('SELECT user_id, expires_at FROM sessions WHERE token_hash = ?').get(hashToken(token));
    if (session && session.expires_at > Date.now()) req.userId = session.user_id;
    else if (session) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
  }
  next();
}
app.use(attachUser);

function requireAuth(req, res, next) {
  if (!req.userId) return res.status(401).json({ error: 'Sign in to continue.' });
  next();
}
function cleanEmail(value) {
  return String(value || '').trim().toLowerCase();
}
function safeNumber(value, field, max = 1_000_000_000) {
  const number = Number(value ?? 0);
  if (!Number.isFinite(number) || number < 0 || number > max) {
    throw new TypeError(`${field} must be between 0 and ${max}.`);
  }
  return number;
}
function validateProfile(input) {
  const typeOptions = ['individual', 'salaried', 'freelancer', 'sole_proprietor', 'partnership', 'llp', 'company', 'huf', 'other'];
  const residencyOptions = ['resident', 'non_resident', 'rnor'];
  if (!typeOptions.includes(input.taxpayerType)) throw new TypeError('Choose a valid taxpayer type.');
  if (!residencyOptions.includes(input.residency)) throw new TypeError('Choose a valid residential status.');
  const age = Number(input.age);
  if (!Number.isInteger(age) || age < 18 || age > 120) throw new TypeError('Age must be a whole number between 18 and 120.');
  if (input.taxYear !== '2026-27') throw new TypeError('This MVP currently supports Tax Year 2026–27 only.');
  return {
    taxpayerType: input.taxpayerType,
    residency: input.residency,
    age,
    taxYear: input.taxYear,
    salaryIncome: safeNumber(input.salaryIncome, 'Salary income'),
    businessProfit: safeNumber(input.businessProfit, 'Business/professional profit'),
    interestIncome: safeNumber(input.interestIncome, 'Interest income'),
    otherIncome: safeNumber(input.otherIncome, 'Other ordinary income'),
    specialRateIncome: safeNumber(input.specialRateIncome, 'Special-rate income'),
    tds: safeNumber(input.tds, 'TDS'),
    advanceTax: safeNumber(input.advanceTax, 'Advance tax'),
    selfAssessmentTax: safeNumber(input.selfAssessmentTax, 'Self-assessment tax'),
  };
}

app.get('/api/health', (_req, res) => res.json({ status: 'ok', product: 'TaxSaathi AI', environment: isProduction ? 'production' : 'development' }));

app.post('/api/auth/register', (req, res) => {
  const email = cleanEmail(req.body?.email);
  const password = String(req.body?.password || '');
  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
  if (password.length < 10 || password.length > 128) return res.status(400).json({ error: 'Use a password between 10 and 128 characters.' });
  if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) return res.status(409).json({ error: 'An account already exists for this email.' });

  const id = randomBytes(16).toString('hex');
  const salt = randomBytes(16).toString('hex');
  const passwordHash = `${salt}:${scryptSync(password, salt, 64).toString('hex')}`;
  db.prepare('INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)').run(id, email, passwordHash, nowIso());
  saveProfile(id, { taxpayerType: 'salaried', residency: 'resident', age: 25, taxYear: '2026-27', salaryIncome: 0, businessProfit: 0, interestIncome: 0, otherIncome: 0, specialRateIncome: 0, tds: 0, advanceTax: 0, selfAssessmentTax: 0 });
  createSession(id, res);
  return res.status(201).json({ user: { id, email } });
});

function createSession(userId, res) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = Date.now() + sessionDurationSeconds * 1000;
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(hashToken(token), userId, expiresAt);
  setSessionCookie(res, token);
}

app.post('/api/auth/login', (req, res) => {
  const email = cleanEmail(req.body?.email);
  const password = String(req.body?.password || '');
  const user = db.prepare('SELECT id, email, password_hash FROM users WHERE email = ?').get(email);
  if (!user) return res.status(401).json({ error: 'Email or password is incorrect.' });
  const [salt, savedHash] = user.password_hash.split(':');
  const candidate = scryptSync(password, salt, 64);
  const saved = Buffer.from(savedHash, 'hex');
  if (candidate.length !== saved.length || !timingSafeEqual(candidate, saved)) return res.status(401).json({ error: 'Email or password is incorrect.' });
  createSession(user.id, res);
  return res.json({ user: { id: user.id, email: user.email } });
});

app.post('/api/auth/logout', requireAuth, (req, res) => {
  const token = parseCookies(req.headers.cookie || '')[cookieName];
  if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashToken(token));
  clearSessionCookie(res);
  res.json({ success: true });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const user = db.prepare('SELECT id, email, created_at FROM users WHERE id = ?').get(req.userId);
  res.json({ user });
});

app.get('/api/meta', requireAuth, (_req, res) => {
  const rules = RULESETS.get('2026-27');
  res.json({ product: 'TaxSaathi AI', release: 'MVP 0.1.0', supportedTaxYears: ['2026-27'], rules: { ruleSetId: rules.ruleSetId, law: rules.law, section: rules.provision, verifiedAt: rules.verifiedAt, sources: rules.sources }, filing: { directSubmissionEnabled: false, reason: 'Direct filing requires an authorized e-Return Intermediary integration and taxpayer authorization.' } });
});

app.get('/api/profile', requireAuth, (req, res) => res.json({ profile: getProfile(req.userId) }));
app.put('/api/profile', requireAuth, (req, res) => {
  try {
    const profile = validateProfile(req.body || {});
    saveProfile(req.userId, profile);
    res.json({ profile });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.get('/api/tax/rules/:taxYear', requireAuth, (req, res) => {
  const rules = RULESETS.get(req.params.taxYear);
  if (!rules) return res.status(404).json({ error: 'No versioned tax rules are available for this tax year.' });
  res.json({ rules });
});

app.post('/api/tax/calculate', requireAuth, (req, res) => {
  try {
    const profile = validateProfile(req.body || {});
    const result = calculateTax(profile);
    res.json({ result });
  } catch (error) {
    res.status(error.status || 400).json({ error: error.message });
  }
});

app.get('/api/benefits', requireAuth, (req, res) => {
  res.json({ candidates: getBenefitCandidates(getProfile(req.userId)) });
});

app.get('/api/consents', requireAuth, (req, res) => {
  const rows = db.prepare('SELECT purpose, granted, notice_version, updated_at FROM consents WHERE user_id = ?').all(req.userId);
  res.json({ consents: rows.map((row) => ({ ...row, granted: Boolean(row.granted) })) });
});

app.post('/api/consents', requireAuth, (req, res) => {
  const purpose = String(req.body?.purpose || '');
  const granted = Boolean(req.body?.granted);
  const noticeVersion = String(req.body?.noticeVersion || '');
  if (purpose !== 'historical_financial_data') return res.status(400).json({ error: 'Unsupported consent purpose.' });
  if (granted && noticeVersion !== 'history-v1') return res.status(400).json({ error: 'A current consent notice version is required.' });
  db.prepare(`INSERT INTO consents (user_id, purpose, granted, notice_version, updated_at) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(user_id, purpose) DO UPDATE SET granted = excluded.granted, notice_version = excluded.notice_version, updated_at = excluded.updated_at`)
    .run(req.userId, purpose, granted ? 1 : 0, noticeVersion || 'history-v1', nowIso());
  if (!granted) db.prepare('DELETE FROM history_snapshots WHERE user_id = ?').run(req.userId);
  res.json({ purpose, granted, historyDeletedOnRevocation: !granted });
});

app.get('/api/history', requireAuth, (req, res) => {
  if (!hasHistoryConsent(req.userId)) return res.json({ consentGranted: false, entries: [] });
  const entries = db.prepare('SELECT id, tax_year, snapshot_json, created_at FROM history_snapshots WHERE user_id = ? ORDER BY created_at DESC').all(req.userId);
  res.json({ consentGranted: true, entries: entries.map((row) => ({ id: row.id, taxYear: row.tax_year, snapshot: decryptJson(row.snapshot_json), createdAt: row.created_at })) });
});

app.post('/api/history/snapshot', requireAuth, (req, res) => {
  if (!hasHistoryConsent(req.userId)) return res.status(403).json({ error: 'Give explicit consent before saving historical financial information.' });
  try {
    const profile = getProfile(req.userId);
    const result = calculateTax(profile);
    const id = randomBytes(12).toString('hex');
    const snapshot = { profile, taxSummary: { taxableIncome: result.taxableIncome, totalTax: result.totalTax, taxesPaid: result.taxesPaid, balance: result.balance, ruleSetId: result.ruleSetId } };
    db.prepare('INSERT INTO history_snapshots (id, user_id, tax_year, snapshot_json, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(id, req.userId, profile.taxYear, encryptJson(snapshot), nowIso());
    res.status(201).json({ id, createdAt: nowIso(), message: 'Financial snapshot saved with your consent.' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.delete('/api/history', requireAuth, (req, res) => {
  db.prepare('DELETE FROM history_snapshots WHERE user_id = ?').run(req.userId);
  res.json({ success: true, message: 'Historical financial snapshots deleted.' });
});

const documentItems = [
  { key: 'form16', title: 'Form 16 / salary certificate', detail: 'For salary income and TDS reconciliation.', group: 'Income' },
  { key: 'ais', title: 'AIS / TIS and Form 26AS', detail: 'Review reported income, tax credits and information statements.', group: 'Income' },
  { key: 'bank-interest', title: 'Bank interest certificates', detail: 'Savings, fixed-deposit and other interest statements.', group: 'Income' },
  { key: 'business-ledger', title: 'Business income and expense ledger', detail: 'For freelancers and proprietors; keep invoices and payment evidence.', group: 'Business' },
  { key: 'capital-gains', title: 'Capital gains statements', detail: 'Broker, mutual fund and asset sale statements. Requires a specialist calculation in this MVP.', group: 'Investments' },
  { key: 'deduction-proof', title: 'Investment / insurance proof', detail: 'Only relevant where a deduction or exemption is legally available under the selected regime.', group: 'Benefits' },
  { key: 'rent-proof', title: 'Rent receipts and rental details', detail: 'For review of any potentially eligible HRA exemption.', group: 'Benefits' },
  { key: 'home-loan', title: 'Home-loan interest certificate', detail: 'For review of property and loan-related tax treatment.', group: 'Benefits' },
  { key: 'tax-paid', title: 'Advance and self-assessment tax challans', detail: 'Reconcile tax payments with the return.', group: 'Tax paid' },
];

app.get('/api/documents', requireAuth, (req, res) => {
  const profile = getProfile(req.userId);
  const rows = db.prepare('SELECT item_key, completed FROM document_checklist WHERE user_id = ? AND tax_year = ?').all(req.userId, profile.taxYear);
  const completed = new Map(rows.map((row) => [row.item_key, Boolean(row.completed)]));
  res.json({ documents: documentItems.map((item) => ({ ...item, completed: completed.get(item.key) || false })) });
});

app.put('/api/documents/:key', requireAuth, (req, res) => {
  const item = documentItems.find((doc) => doc.key === req.params.key);
  if (!item) return res.status(404).json({ error: 'Document checklist item not found.' });
  const profile = getProfile(req.userId);
  const completed = Boolean(req.body?.completed);
  db.prepare(`INSERT INTO document_checklist (user_id, item_key, tax_year, completed, updated_at) VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(user_id, item_key, tax_year) DO UPDATE SET completed = excluded.completed, updated_at = excluded.updated_at`)
    .run(req.userId, item.key, profile.taxYear, completed ? 1 : 0, nowIso());
  res.json({ key: item.key, completed });
});

app.post('/api/filing/prepare', requireAuth, (req, res) => {
  try {
    const profile = getProfile(req.userId);
    if (!['salaried', 'freelancer', 'sole_proprietor'].includes(profile.taxpayerType)) {
      return res.status(422).json({ error: 'This entity type is not supported in the filing-preparation MVP. Use a qualified tax professional.' });
    }
    if (profile.residency !== 'resident') {
      return res.status(422).json({ error: 'Non-resident and RNOR filings are not supported in this MVP.' });
    }
    const result = calculateTax(profile);
    const checkRows = db.prepare('SELECT item_key, completed FROM document_checklist WHERE user_id = ? AND tax_year = ?').all(req.userId, profile.taxYear);
    const completed = new Set(checkRows.filter((row) => row.completed).map((row) => row.item_key));
    const checklist = documentItems.map((item) => ({ key: item.key, title: item.title, completed: completed.has(item.key) }));
    const draft = {
      product: 'TaxSaathi AI',
      documentType: 'return_preparation_summary',
      status: 'prepared_for_user_review',
      submissionStatus: 'not_submitted',
      taxYear: profile.taxYear,
      law: result.law,
      ruleSetId: result.ruleSetId,
      generatedAt: nowIso(),
      profileSummary: { taxpayerType: profile.taxpayerType, residency: profile.residency },
      taxEstimate: result,
      documentChecklist: checklist,
      notes: [
        'This is a preparation summary only. No return has been transmitted to the Income Tax Department.',
        'Review all data, exemptions, deductions, special-rate income, tax credits and filing schedules with an authorized professional before filing.',
        'Direct e-filing is disabled until an authorized ERI integration and taxpayer authorization are available.'
      ]
    };
    res.json({ draft });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/gst/calculate', requireAuth, (req, res) => {
  try {
    const amount = safeNumber(req.body?.amount, 'Amount');
    const rate = Number(req.body?.rate);
    const mode = req.body?.mode === 'inclusive' ? 'inclusive' : 'exclusive';
    const supply = req.body?.supply === 'interstate' ? 'interstate' : 'intrastate';
    if (!Number.isFinite(rate) || ![0, 0.25, 3, 5, 12, 18, 28].includes(rate)) throw new TypeError('Choose a supported illustrative GST rate. Actual rates depend on HSN/SAC classification.');
    const base = mode === 'inclusive' ? amount / (1 + rate / 100) : amount;
    const tax = amount - base;
    const gstAmount = mode === 'inclusive' ? tax : amount * rate / 100;
    res.json({ result: { taxableValue: Math.round(base * 100) / 100, gstAmount: Math.round(gstAmount * 100) / 100, total: Math.round((base + gstAmount) * 100) / 100, rate, supply, cgst: supply === 'intrastate' ? Math.round(gstAmount / 2 * 100) / 100 : 0, sgst: supply === 'intrastate' ? Math.round(gstAmount / 2 * 100) / 100 : 0, igst: supply === 'interstate' ? Math.round(gstAmount * 100) / 100 : 0 } });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

if (isProduction) {
  const distDir = resolve(thisDir, '../dist');
  if (existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => res.sendFile(resolve(distDir, 'index.html')));
  }
}

app.use((error, _req, res, _next) => {
  console.error(error);
  res.status(500).json({ error: 'Unexpected server error.' });
});

app.listen(PORT, () => {
  console.log(`TaxSaathi API running on http://localhost:${PORT}`);
  if (!isProduction) console.log('Demo login: demo@taxsaathi.ai / Demo@12345');
});
