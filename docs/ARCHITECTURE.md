# Architecture

## Logical components

```text
React + Vite web client
  ├─ Authentication and profile forms
  ├─ Tax estimate / benefits / document readiness
  ├─ Consent & history controls
  ├─ Filing preparation and GST calculator
  └─ API client (same-origin /api)
          │
          ▼
Node.js + Express API
  ├─ Auth/session service (scrypt passwords, hashed opaque sessions)
  ├─ Profile service (validated schema)
  ├─ Consent service (purpose + notice version)
  ├─ History service (hard consent gate)
  ├─ Tax engine (deterministic, versioned JSON rules)
  ├─ Benefit candidate rules (non-binding suggestions)
  ├─ Document checklist service
  ├─ Filing preparation service (no submission)
  └─ GST estimator
          │
          ▼
SQLite prototype store
  ├─ Users and sessions
  ├─ Encrypted profile JSON
  ├─ Consent records
  ├─ Encrypted history snapshots
  └─ Document checklist state
```

## Backend boundaries

- `server/engine/taxEngine.js`: pure calculation logic. It consumes structured inputs and an explicit ruleset; it does not access the database or an LLM.
- `server/tax-rules/*.json`: immutable year/regime/entity rule packs. New legal periods should add a new file and new golden tests, not mutate existing rules used for filed returns.
- `server/engine/benefits.js`: prompts for review; does not calculate or assert legal entitlement.
- `server/index.js`: API, authentication, authorization, validation and workflows.
- `server/database.js`: persistence and purpose-specific consent lookup.
- `server/crypto.js`: AES-256-GCM encryption for profile and historical snapshot JSON at rest. Production requires `TAXSAATHI_DATA_KEY`; the development fallback is a known local-only key and is not suitable for real data.

## Security notes

- Session cookie: `HttpOnly`, `SameSite=Strict`, `Path=/`, 12-hour expiry; `Secure` in production.
- Session token: cryptographically random; only SHA-256 hash is stored in the database.
- Passwords: scrypt with per-user random salt.
- Financial profile and history payloads: AES-256-GCM encrypted before writing to SQLite.
- Historical snapshots: write endpoint checks explicit `historical_financial_data` consent.
- Revocation: changes consent to false and deletes stored snapshots.
- Demo only: SQLite file is local, the development encryption key is predictable and the sample account is seeded. Do not put real taxpayer data into the demo.

## Production target

Replace local SQLite with managed Postgres or an equivalent database, use cloud KMS/HSM-backed encryption keys, use a central identity provider with MFA, introduce rate limiting and anomaly detection, secure document object storage, background job isolation, audit logging, backup/restore testing, and a tenant-aware access-control model. Use private networking and secrets management. Do not log financial payloads.
