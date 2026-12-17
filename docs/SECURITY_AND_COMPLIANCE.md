# Security, consent and compliance notes

## Current prototype safeguards

- Passwords are scrypt-hashed with a random per-account salt.
- Opaque session tokens are generated from cryptographic randomness; only token hashes are stored.
- Browser session cookies are HttpOnly and SameSite=Strict; production sets Secure.
- Financial profile and history JSON is encrypted with AES-256-GCM before SQLite persistence.
- A production deployment requires `TAXSAATHI_DATA_KEY` and fails closed if it is missing.
- Historical financial snapshots are stored only after the user grants a separate purpose-specific consent.
- Revoking the history consent deletes existing snapshots.
- Tax computation runs locally in deterministic code; no LLM is called by the tax engine.
- The MVP deliberately has no PAN/Aadhaar input or document upload field.

## Limitations of this MVP

This is not a security certification. The local demo uses a seeded account, a predictable development-only data-encryption key, a local SQLite database and a simple session implementation. It has not undergone penetration testing, independent code review, threat modelling or legal assessment. No real taxpayer data should be entered.

Before production, add:

1. Identity proofing and MFA / passkeys, secure password reset and session revocation across devices.
2. IP/account rate limiting, bot mitigation, anomaly detection and abuse monitoring.
3. CSRF defence appropriate to the deployed origin and complete CORS/origin policy.
4. KMS/HSM-managed key derivation, key rotation, envelope encryption and tested recovery.
5. Managed database with private networking, row-level tenant isolation, backups and restore drills.
6. Audit records for profile access, staff actions, consent changes, exports and deletion.
7. Data retention schedule, data principal rights workflows, grievance/contact process and incident response.
8. Secure document storage, file-type validation, malware scanning, PDF parsing isolation and verified deletion.
9. Vendor / LLM due diligence, contractual data-processing safeguards and no model training on taxpayer information by default.
10. Independent security assessment, privacy impact review and Indian tax/legal review.

## Consent design

The history consent is separate from account creation. It explains that saved snapshots include profile income fields, tax summary, rule-set ID and tax year. It does not enable direct filing, marketing or third-party sharing. A user can revoke consent at any time; revocation deletes all stored snapshots.

This prototype records consent purpose, state, notice version and timestamp. Production must provide a full-purpose notice, proof of affirmative action, withdrawal process, data access/correction/deletion workflow, contact details and retention controls in line with applicable law and commencement timelines.

## Filing authorization

Tax preparation and actual filing are separate product capabilities. Actual Income Tax Department filing requires appropriate ERI onboarding / authorization, an approved integration, taxpayer/client consent and a compliant filing workflow. Do not expose a “File now” action until these are complete and tested.
