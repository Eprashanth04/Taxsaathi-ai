# TaxSaathi AI — India tax platform MVP

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/Eprashanth04/Taxsaathi-ai)

## Live demo

Deploy this repository with the button above. Render will create the web service and provide its public URL when deployment finishes. The deployment uses a persistent disk for the SQLite database and generates the encryption key automatically. A Render Starter web service is configured so the persistent disk is available; review Render's current pricing before creating it. Do not enter real PAN, Aadhaar, bank or tax data into this prototype.

TaxSaathi AI is a React + Node.js MVP for an Indian tax-planning and assisted return-preparation product. The current build is rules-based and AI-ready; it does not yet call an LLM or extract fields from uploaded tax documents. It demonstrates a versioned tax-rules engine, a personal income tax estimate for resident individuals under the default regime for Tax Year 2026–27, a tax-benefit review checklist, document readiness, consent-controlled financial history, a preparation-summary export and an illustrative GST calculator.

> **Prototype / not production tax software.** Do not enter real PAN, Aadhaar, bank or tax documents into this demo. The app stores data in SQLite and includes a sample account. It does not connect to the Income Tax Department, retrieve AIS/26AS/Form 16, upload documents, calculate capital gains, calculate entity-level company/LLP tax, or submit/e-verify returns.

## Run locally

Requirements: Node.js 22.5+ and npm. This prototype uses Node.js built-in `node:sqlite` (experimental in Node 22); use the documented Node version and do not treat the local SQLite setup as a production database.

```bash
npm install
npm run dev
```

Vite serves the frontend locally and proxies `/api` requests to the API service.

### Demo account

- Email: `demo@taxsaathi.ai`
- Password: `Demo@12345`

The demo account uses synthetic sample figures. The demo database is created at `server/storage/taxsaathi.db` on first run.

### Production-style local build

```bash
npm run build
```

PowerShell:

```powershell
$env:TAXSAATHI_DATA_KEY = "replace-with-a-long-random-secret-value"
npm start
```

Bash:

```bash
TAXSAATHI_DATA_KEY="replace-with-a-long-random-secret-value" npm start
```

Set a strong, unique `TAXSAATHI_DATA_KEY` of at least 32 characters and store it in a managed secrets service. In production the API refuses to start without this key. The key is used to derive the AES-256-GCM data-at-rest encryption key. `npm start` sets production mode automatically. Back up the database and key separately; losing the key makes encrypted financial profiles and snapshots unreadable.

The production command serves the Vite build from the Express service on port 4000 by default. Set `PORT` and `TAXSAATHI_DB_PATH` as needed. The Render deployment configuration is in `render.yaml`.

## What works in this MVP

- Create an account or use the demo account.
- Password hashing with scrypt; opaque random sessions stored as SHA-256 hashes; HttpOnly, SameSite=Strict cookies.
- Financial profile for salaried individuals, freelancers, sole proprietors and additional entity types (unsupported entity types are flagged rather than calculated as if they were individuals).
- Versioned, deterministic TY 2026–27 default-regime individual tax engine.
- Salary standard deduction, slab calculation, eligible resident-individual rebate, marginal relief, 4% cess and reconciliation against TDS / advance tax / self-assessment tax.
- Tax-benefit discovery checklist. Recommendations are candidates for review, not confirmed deductions.
- Persistent document checklist (document files themselves are not uploaded or stored).
- Explicit opt-in for historical financial snapshots. No history is saved until consent is granted. Revoking consent deletes stored snapshots.
- Return preparation summary exported as JSON for user / CA review. It is not an ITR upload file.
- Illustrative GST inclusive/exclusive calculator with CGST/SGST or IGST split.
- Automated tax-engine unit tests.

## Tax engine scope

The rules file is `server/tax-rules/in-ty-2026-27-default-individual.json`. Its rule-set ID is `IN-TY-2026-27-ITA2025-DEFAULT-INDIVIDUAL-1.0.0`.

For supported resident individuals, it uses the default-regime rates for TY 2026–27, applies the configured ₹75,000 salary standard deduction, the ₹12 lakh resident-individual rebate threshold (maximum ₹60,000), marginal relief in the threshold band and 4% health and education cess. Tax is rounded to the nearest rupee for this estimate.

The engine deliberately does **not** compute special-rate income (including capital gains), surcharge / surcharge marginal relief, foreign income or treaty positions, complex losses, presumptive-tax eligibility, depreciation, all deduction/exemption cases, company/LLP/partnership/HUF taxation, GST returns or complete ITR schedules. Inputs that put the estimate outside scope produce explicit warnings or an unsupported-case marker.

The tax rule file contains official source URLs and a verification date. Tax rules must be reviewed by a qualified Indian tax professional and updated through a signed/version-controlled release for each tax year. A tax-law change must never silently overwrite an older ruleset.

## Tests

```bash
npm test
```

## Product documents

- `PRODUCT_SPEC.md` — product requirements, personas, scope, workflows and acceptance criteria.
- `docs/ARCHITECTURE.md` — service boundaries and deployment model.
- `docs/API.md` — MVP HTTP API contract.
- `docs/SECURITY_AND_COMPLIANCE.md` — data model, consent design and pre-launch release gates.
- `docs/TAX_RULES_AND_LIMITATIONS.md` — rule version, assumptions and limitations.

## Suggested next build stages

1. Production identity, MFA, managed database, secrets, backups, audit logs, observability and security assessment.
2. Secure encrypted document storage and extraction pipeline with human confirmation and provenance tracking.
3. Historical tax-year rule packs and old-regime computation / comparison with test vectors certified by tax professionals.
4. Capital gains, multiple income sources, residential edge cases, business books, presumptive taxation and entity tax modules.
5. CA review workspace, secure client authorization, ERI application / onboarding, Department API integration, return validation, filing and e-verification.
6. GST registration, rate classification, ITC reconciliation and return workflows through appropriate authorized integration.

## License and use

Internal prototype. No legal, tax or financial advice is provided by the software. Validate all computations and filing positions before use with real taxpayers.
