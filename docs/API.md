# MVP API contract

All API routes are same-origin under `/api`. Authenticated routes use the `taxsaathi_session` HttpOnly cookie.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | API health |
| POST | `/auth/register` | Create account |
| POST | `/auth/login` | Start session |
| POST | `/auth/logout` | Revoke session |
| GET | `/auth/me` | Current account |
| GET | `/meta` | Release, ruleset and filing boundary |
| GET | `/profile` | Read current financial profile |
| PUT | `/profile` | Validate and save profile |
| GET | `/tax/rules/:taxYear` | Read immutable versioned rules |
| POST | `/tax/calculate` | Calculate estimate from supplied profile |
| GET | `/benefits` | List potential benefit checks |
| GET | `/consents` | Read user consent states |
| POST | `/consents` | Grant/revoke history consent |
| GET | `/history` | List history if consent is on |
| POST | `/history/snapshot` | Save profile/tax summary snapshot (consent required) |
| DELETE | `/history` | Delete all snapshots |
| GET | `/documents` | Read checklist |
| PUT | `/documents/:key` | Update checklist item |
| POST | `/filing/prepare` | Generate user-review preparation summary |
| POST | `/gst/calculate` | Calculate illustrative GST split |

## Important contracts

### Profile

The MVP accepts `taxpayerType`, `residency`, `age`, `taxYear`, `salaryIncome`, `businessProfit`, `interestIncome`, `otherIncome`, `specialRateIncome`, `tds`, `advanceTax` and `selfAssessmentTax`. Amounts must be non-negative finite INR values. `taxYear` is currently restricted to `2026-27`.

### History consent

```json
{
  "purpose": "historical_financial_data",
  "granted": true,
  "noticeVersion": "history-v1"
}
```

A snapshot write without consent returns HTTP 403. Turning consent off deletes saved financial snapshots.

### Tax estimate

`POST /tax/calculate` returns the rule-set ID, income inputs, standard deduction, taxable income, slab breakdown, rebate, marginal relief, cess, total tax, credits, balance, warnings and unsupported cases. The estimate should not be treated as final where `isCompleteEstimate` is false or warnings apply.

### Filing preparation

`POST /filing/prepare` returns a JSON object with `status: "prepared_for_user_review"` and `submissionStatus: "not_submitted"`. It does not submit anything to a government portal and is not an official ITR JSON/XML utility output.

### GST

`POST /gst/calculate` accepts `amount`, `rate`, `mode` (`exclusive` or `inclusive`) and `supply` (`intrastate` or `interstate`). Rates are illustrative selections only; the app does not select a rate based on HSN/SAC.
