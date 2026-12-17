# TaxSaathi AI — Product Specification

**Version:** 0.1.0 (MVP)  
**Market:** India  
**Platform:** Responsive web application  
**Primary workflow:** AI-assisted, user-reviewed tax preparation  
**Technical baseline:** React + Vite, Node.js + Express, SQLite prototype storage, versioned deterministic tax rules

## 1. Product vision

TaxSaathi AI is a guided tax workspace for individuals and organisations in India. It brings income information, tax estimates, potential tax benefits, supporting records and return-preparation steps into one place. It should make tax obligations understandable without hiding assumptions or treating a possible deduction as an established entitlement.

The product should use user-authorized financial history to reduce repeated data entry, identify changes year over year and surface relevant follow-up questions. The user remains the decision-maker: no tax claim is made, return is submitted, or financial transaction is initiated without explicit review and authorization.

## 2. Target users and staged coverage

| Segment | Need | MVP coverage |
|---|---|---|
| Salaried individuals | Salary, TDS, standard deduction, benefits and ITR preparation | Supported for TY 2026–27 default-regime estimate when resident individual |
| Freelancers / professionals | Business or professional income, expenses, tax credits | Net profit can be entered; presumptive taxation and detailed books are out of scope |
| Sole proprietors | Personal/business income visibility | Net profit can be entered; business tax computation is not certified |
| Partnership / LLP | Entity-level tax and compliance | Profile can be recorded; calculator and filing are blocked |
| Companies | Corporate tax, MAT and filings | Not calculated in MVP |
| HUF / other persons | Applicable rules differ | Profile can be recorded; calculator and filing are blocked |
| Tax professionals / CAs | Client records and review workflows | Future professional workspace |

“Everyone” is the long-term audience. The MVP does not imply that a single individual tax engine is valid for all taxpayer classes.

## 3. Core value propositions

1. **One reusable financial profile:** store user-authorized profile values and avoid repeatedly asking for unchanged information.
2. **Explainable tax estimates:** expose inputs, rule-set version, tax slabs, deductions, rebate, cess and payments.
3. **Benefit discovery:** identify potential areas to review, explain the applicable regime and evidence required, and avoid auto-claiming.
4. **Consent-first financial history:** prior-year snapshots remain off until the user opts in; revocation deletes saved snapshots.
5. **Assisted filing:** organize a draft, highlight unsupported cases and prepare the user for professional or authorized filing.
6. **Business expansion path:** add GST, business tax, professional tools and entity compliance as separate rule modules.

## 4. MVP modules

### 4.1 Account and profile
- Email/password account creation and sign-in.
- Financial profile fields: taxpayer category, residential status, age, tax year, salary/pension, net business/professional profit, interest, other ordinary-rate income, special-rate income, TDS/TCS, advance tax and self-assessment tax.
- No PAN, Aadhaar, bank account number or source document upload in the MVP.
- Taxpayer category is not treated as proof of legal status. Unsupported categories are blocked from tax estimate and return preparation.

### 4.2 Tax calculator
- Tax-year-versioned rules; current supported pack: TY 2026–27, Income-tax Act, 2025, default regime, resident individual.
- Apply ₹75,000 standard deduction against entered salary/pension income, capped at salary amount.
- Apply ordinary slab rates, eligible rebate, marginal relief, 4% cess, and subtract TDS/TCS, advance tax and self-assessment tax.
- Display slab calculation and flags for unsupported categories.
- Display an estimate-only warning when special-rate income, surcharge threshold, non-resident status or unsupported taxpayer type is present.

### 4.3 Benefits finder
- Generate review candidates such as eligible savings/investments, health insurance, NPS contributions, HRA, home-loan tax treatment, salary standard deduction and genuine business expenses.
- Present regime-specific notes and documentation prompts.
- Never treat a suggested benefit as eligible without user facts, evidence and appropriate tax-rule validation.
- No old-regime computation in MVP.

### 4.4 Document checklist
- Checklist for salary certificate/Form 16, AIS/TIS/Form 26AS, bank interest, business ledger, capital gains statements, tax proofs, rent documents, home-loan certificate and tax challans.
- Checklist state is stored; source documents are not uploaded or stored.

### 4.5 Consent-based history
- Separate purpose: `historical_financial_data`.
- Clear notice `history-v1` describes information saved and use purpose.
- No snapshot can be written before explicit consent.
- Snapshot stores only the user profile and tax estimate summary.
- Revocation deletes all financial snapshots for that user.
- User can delete history independently.

### 4.6 Assisted return preparation
- Generate a preparation-summary JSON that includes the tax estimate, rule-set ID, document checklist and mandatory review notes.
- Clearly label status as `prepared_for_user_review` and submission status as `not_submitted`.
- Direct ITR submission and e-verification are disabled.

### 4.7 GST calculator
- Illustrative inclusive/exclusive calculator with selected GST rate and intra-state / inter-state split.
- Does not classify product/service HSN/SAC, decide registration, compute ITC, create a GST return or submit to GSTN.

## 5. Key user journeys

### First-time user
1. Create account or sign in.
2. Review the privacy notice and open a personal workspace.
3. Enter taxpayer type, residential status and tax-year income fields.
4. Calculate estimated tax and inspect the tax breakdown.
5. Review benefit candidates and gather relevant records.
6. Complete document checklist.
7. Generate a preparation summary.
8. Review the summary and share it with a qualified tax professional or use an authorized filing route outside the MVP.

### Returning user with historical memory
1. User explicitly enables historical financial data consent.
2. User saves a snapshot after reviewing the profile.
3. In a later session, user opens prior snapshots and manually compares changed values.
4. User confirms whether historical income, employer, investments and deductions still apply.
5. Current-year values are updated and recalculated with the current-year ruleset.
6. User may revoke consent; stored snapshots are deleted.

### Freelancer
1. Select freelancer / professional.
2. Enter a net profit figure prepared from books.
3. Review the business expense evidence checklist.
4. MVP calculates an illustrative ordinary slab-rate estimate only.
5. Presumptive taxation, depreciation, loss set-off, GST and business return schedules are flagged for professional review.

### Company / LLP / partnership
1. User can create a profile and explore the GST estimator.
2. Tax calculation and filing actions explain that entity tax is not available in the current MVP.
3. User is directed to a qualified tax professional. No individual tax rates are applied to an entity.

## 6. MVP acceptance criteria

- A user can register, sign in, sign out and return to their account.
- Passwords are not stored in plaintext.
- Profile values persist across sessions.
- Tax estimates are computed by backend tax-engine code, not an LLM.
- The user can inspect the tax-rule set ID and tax-year basis.
- Out-of-scope inputs are visibly flagged.
- Benefits are labelled as potential review items, not guaranteed deductions.
- Historical data cannot be saved until explicit consent is enabled.
- Consent revocation deletes historical snapshots.
- Filing preparation returns a reviewable draft whose submission state is `not_submitted`.
- The GST calculator distinguishes CGST/SGST from IGST for the selected supply type.
- Unit tests cover slab calculations, rebate, marginal relief, credits and unsupported inputs.

## 7. Non-functional requirements for production

- Strong authentication, MFA and session rotation.
- Encryption in transit and at rest, managed key rotation and segregated environments.
- Tenant isolation, least-privilege access and auditable staff access.
- Data minimisation, purpose limitation, retention schedules and user rights flows.
- Secure document ingestion, malware scanning, encryption and strict deletion controls.
- No model training on taxpayer data by default; model providers must be contractually and technically configured accordingly.
- Model outputs must be source-grounded, explainable, and human-confirmed; tax math stays deterministic.
- Versioned tax rule packs, tax-professional sign-off, golden test cases and rollback.
- Observability without logging sensitive financial payloads.
- Independent penetration test and privacy / legal assessment before public launch.

## 8. Product metrics

- Profile completion rate.
- Percentage of estimates with all required fields verified.
- Document checklist completion rate.
- Benefit candidate review-to-confirmation rate.
- Preparation-summary completion rate.
- Calculation defect rate against signed-off tax-professional test vectors.
- Support / correction rate after professional review.
- Consent opt-in and revocation rates, measured without dark patterns.

## 9. Roadmap

**P0 — MVP:** profile, default-regime TY 2026–27 calculator, benefit checklist, document checklist, consent-based snapshots, preparation-summary export and GST estimator.

**P1 — Individual tax depth:** old-regime calculations, age/residency edge cases, exemptions and deductions, multiple incomes, capital gains, loss set-off, surcharge and old-year rulesets. Requires tax-professional-approved test vectors.

**P2 — Document intelligence:** encrypted uploads, PDF parsing, Form 16/AIS/26AS mapping, extraction confidence, source references and human confirmation.

**P3 — Filing integration:** ERI onboarding, client authorization, prefill, ITR schemas, official validations, submission, e-verification and acknowledgements.

**P4 — Business suite:** freelancer books, presumptive taxation, GST classification/ITC/returns, proprietorship workflows, partnership/LLP/company rules and CA workspace.

## 10. Product principles

- Explain before recommending.
- Show rule version and assumptions beside calculations.
- Ask for evidence before suggesting a claim.
- Don't confuse tax avoidance with lawful tax planning or illegal tax evasion.
- Never infer consent from account creation, document upload or prior-year activity.
- Never submit without user approval and an authorized integration.
- Never silently reuse a prior-year figure as a current-year fact.
