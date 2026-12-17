# Tax rules and limitations — MVP

## Current ruleset

- Country: India
- Tax year: 2026–27
- Law: Income-tax Act, 2025
- Regime: default regime
- Taxpayer: resident individual only for a complete estimate
- Rule set: `IN-TY-2026-27-ITA2025-DEFAULT-INDIVIDUAL-1.0.0`
- Verified: 17 December 2026

The current rule pack includes:

| Taxable income band | Rate |
|---|---:|
| Up to ₹4,00,000 | 0% |
| ₹4,00,001–₹8,00,000 | 5% |
| ₹8,00,001–₹12,00,000 | 10% |
| ₹12,00,001–₹16,00,000 | 15% |
| ₹16,00,001–₹20,00,000 | 20% |
| ₹20,00,001–₹24,00,000 | 25% |
| Above ₹24,00,000 | 30% |

The MVP applies a ₹75,000 salary standard deduction, an eligible resident-individual rebate up to ₹60,000 where taxable income does not exceed ₹12,00,000, marginal relief for income marginally over the rebate threshold, and 4% health and education cess. Tax already paid is subtracted to show an indicative payable/refund balance.

## Explicit exclusions

- Old-regime tax calculation / old-vs-new comparison.
- Special-rate income (capital gains, lottery income and other special-rate categories).
- Surcharge, surcharge marginal relief and higher-income complexities.
- Non-resident / RNOR tax positions, treaty relief and foreign income.
- Company, LLP, partnership, HUF and other entity-specific calculations.
- Presumptive taxation, business depreciation, loss set-off, complex business expense disallowances and audit thresholds.
- Full deductions / exemptions and statutory conditions. Benefits finder outputs review prompts only.
- Tax return form schedules, prefill reconciliation, validation, submission and e-verification.
- GST product/service classification, ITC, registration, tax invoices and returns.

## How to update safely

1. Add a new versioned rule file; never overwrite a ruleset used in a saved preparation.
2. Record the relevant statute, Finance Act, notifications, circulars, effective date, eligible taxpayers, tax regime and source URLs.
3. Obtain sign-off from an Indian tax professional.
4. Add test vectors for income boundaries, rebate boundaries, marginal relief, surcharge thresholds, age, residency, special-rate income and tax credits.
5. Run regression tests against prior-year rule packs.
6. Publish a release note and expose the rule-set ID on every estimate and preparation summary.

## Official references used for the current baseline

- [Finance Bill 2026 memorandum — rates for tax year 2026–27](https://www.indiabudget.gov.in/doc/memo.pdf)
- [Income Tax Department — Budget 2026 FAQs](https://www.incometaxindia.gov.in/documents/20117/15766092/FAQs-Budget-2026%2BUpdated.pdf)
- [Income Tax Department — ERI API specifications](https://www.incometax.gov.in/iec/foportal/api-specifications)
- [Income Tax Department — Assisted filing / ERI overview](https://www.incometax.gov.in/iec/foportal/help/assissted-filing)
- [MeitY / PIB — DPDP Rules 2025 overview](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2190014&lang=1&reg=3)
