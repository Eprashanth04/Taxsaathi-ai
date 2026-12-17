import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateTax, taxBySlabs } from '../server/engine/taxEngine.js';

const base = {
  taxpayerType: 'salaried', residency: 'resident', taxYear: '2026-27',
  salaryIncome: 0, businessProfit: 0, interestIncome: 0, otherIncome: 0,
  specialRateIncome: 0, tds: 0, advanceTax: 0, selfAssessmentTax: 0,
};

test('slab engine taxes only the portion falling in each slab', () => {
  const result = taxBySlabs(1_425_000, [
    { upTo: 400_000, rate: 0 }, { upTo: 800_000, rate: 0.05 },
    { upTo: 1_200_000, rate: 0.1 }, { upTo: 1_600_000, rate: 0.15 },
    { upTo: null, rate: 0.3 },
  ]);
  assert.equal(result.tax, 93_750);
});

test('resident salaried user at taxable income 12 lakh receives full rebate', () => {
  const result = calculateTax({ ...base, salaryIncome: 1_275_000 });
  assert.equal(result.standardDeduction, 75_000);
  assert.equal(result.taxableIncome, 1_200_000);
  assert.equal(result.taxBeforeRebate, 60_000);
  assert.equal(result.rebate, 60_000);
  assert.equal(result.totalTax, 0);
});

test('marginal relief limits tax above 12 lakh to income exceeding threshold in sample case', () => {
  const result = calculateTax({ ...base, salaryIncome: 1_275_000, interestIncome: 10_000 });
  assert.equal(result.taxableIncome, 1_210_000);
  assert.equal(result.taxBeforeRebate, 61_500);
  assert.equal(result.marginalRelief, 51_500);
  assert.equal(result.taxAfterRebate, 10_000);
  assert.equal(result.totalTax, 10_400);
});

test('tax paid is reconciled to show a potential refund', () => {
  const result = calculateTax({ ...base, salaryIncome: 1_275_000, tds: 8_000 });
  assert.equal(result.totalTax, 0);
  assert.equal(result.balance, -8_000);
  assert.equal(result.balanceLabel, 'potential refund');
});

test('special-rate income is not silently included in the estimate', () => {
  const result = calculateTax({ ...base, salaryIncome: 1_275_000, specialRateIncome: 250_000 });
  assert.equal(result.taxableIncome, 1_200_000);
  assert.equal(result.isCompleteEstimate, false);
  assert.ok(result.unsupported.some((message) => message.includes('Special-rate income')));
});

test('company, non-resident and surcharge cases are marked incomplete', () => {
  const company = calculateTax({ ...base, taxpayerType: 'company', salaryIncome: 1_000_000 });
  assert.equal(company.isCompleteEstimate, false);
  const nonResident = calculateTax({ ...base, residency: 'non_resident', salaryIncome: 1_000_000 });
  assert.equal(nonResident.rebate, 0);
  assert.equal(nonResident.isCompleteEstimate, false);
  const highIncome = calculateTax({ ...base, salaryIncome: 5_200_000 });
  assert.ok(highIncome.unsupported.some((message) => message.includes('surcharge')));
});

test('negative or non-finite values are rejected', () => {
  assert.throws(() => calculateTax({ ...base, salaryIncome: -1 }), /salaryIncome must be a number/);
  assert.throws(() => calculateTax({ ...base, salaryIncome: Number.NaN }), /salaryIncome must be a number/);
});

test('freelance net profit input is flagged for specialist review', () => {
  const result = calculateTax({ ...base, taxpayerType: 'freelancer', businessProfit: 500_000 });
  assert.equal(result.isCompleteEstimate, false);
  assert.ok(result.warnings.some((message) => message.includes('Business/professional income')));
});
