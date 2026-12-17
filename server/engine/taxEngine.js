import rules2026 from '../tax-rules/in-ty-2026-27-default-individual.json' with { type: 'json' };

export const RULESETS = new Map([[rules2026.taxYear, rules2026]]);

function money(value, field) {
  const number = Number(value ?? 0);
  if (!Number.isFinite(number) || number < 0 || number > 1_000_000_000) {
    throw new TypeError(`${field} must be a number between 0 and 1,000,000,000.`);
  }
  return Math.round(number * 100) / 100;
}

export function taxBySlabs(income, slabs) {
  let remaining = Math.max(0, income);
  let lower = 0;
  let tax = 0;
  const breakdown = [];

  for (const slab of slabs) {
    const upper = slab.upTo ?? Number.POSITIVE_INFINITY;
    const taxableInSlab = Math.max(0, Math.min(remaining, upper - lower));
    const slabTax = taxableInSlab * slab.rate;
    breakdown.push({
      from: lower,
      to: Number.isFinite(upper) ? upper : null,
      amount: taxableInSlab,
      rate: slab.rate,
      tax: slabTax,
    });
    tax += slabTax;
    remaining -= taxableInSlab;
    lower = upper;
    if (remaining <= 0) break;
  }
  return { tax, breakdown };
}

export function calculateTax(input, options = {}) {
  const taxYear = String(input.taxYear || '2026-27');
  const rules = options.rules || RULESETS.get(taxYear);
  if (!rules) {
    const error = new Error(`No tax rules are configured for tax year ${taxYear}.`);
    error.status = 422;
    throw error;
  }

  const taxpayerType = input.taxpayerType || 'salaried';
  const residency = input.residency || 'resident';
  const supportedTypes = new Set(['individual', 'salaried', 'freelancer', 'sole_proprietor']);
  const warnings = [];
  const unsupported = [];

  if (!supportedTypes.has(taxpayerType)) {
    unsupported.push('The selected taxpayer type is outside this MVP calculator. Individual, freelancer and sole-proprietor estimates only.');
  }
  if (residency !== 'resident') {
    unsupported.push('This MVP rebate and calculation flow is limited to resident individuals. Non-resident and RNOR cases need specialist review.');
  }

  const salaryIncome = money(input.salaryIncome, 'salaryIncome');
  const businessProfit = money(input.businessProfit, 'businessProfit');
  const interestIncome = money(input.interestIncome, 'interestIncome');
  const otherIncome = money(input.otherIncome, 'otherIncome');
  const specialRateIncome = money(input.specialRateIncome, 'specialRateIncome');
  const tds = money(input.tds, 'tds');
  const advanceTax = money(input.advanceTax, 'advanceTax');
  const selfAssessmentTax = money(input.selfAssessmentTax, 'selfAssessmentTax');

  const salaryStandardDeduction = Math.min(salaryIncome, rules.salaryStandardDeduction);
  const ordinaryGrossIncome = salaryIncome + businessProfit + interestIncome + otherIncome;
  const taxableIncome = Math.max(0, Math.round(ordinaryGrossIncome - salaryStandardDeduction));
  const slabResult = taxBySlabs(taxableIncome, rules.slabs);
  let taxBeforeRebate = slabResult.tax;
  let rebate = 0;
  let marginalRelief = 0;
  let taxAfterRebate = taxBeforeRebate;

  if (residency === 'resident' && supportedTypes.has(taxpayerType) && specialRateIncome === 0) {
    if (taxableIncome <= rules.rebate.incomeThreshold) {
      rebate = Math.min(rules.rebate.maximumAmount, taxBeforeRebate);
      taxAfterRebate = Math.max(0, taxBeforeRebate - rebate);
    } else if (rules.rebate.marginalRelief) {
      const excessIncome = taxableIncome - rules.rebate.incomeThreshold;
      if (taxBeforeRebate > excessIncome) {
        taxAfterRebate = excessIncome;
        marginalRelief = taxBeforeRebate - taxAfterRebate;
      }
    }
  }

  const cess = taxAfterRebate * rules.cessRate;
  const totalTax = Math.round(taxAfterRebate + cess);
  const taxesPaid = Math.round(tds + advanceTax + selfAssessmentTax);
  const balance = totalTax - taxesPaid;

  if (specialRateIncome > 0) {
    unsupported.push('Special-rate income was entered but is excluded from this estimate. Capital gains, lottery income and similar categories require separate calculation.');
  }
  if (taxableIncome > rules.surchargeThreshold) {
    unsupported.push('Income exceeds the MVP surcharge threshold. Surcharge and surcharge marginal relief are not included.');
  }
  if (businessProfit > 0) {
    warnings.push('Business/professional income is treated as a supplied net-profit figure. Presumptive taxation, depreciation, loss set-off and detailed expense rules are not evaluated.');
  }
  warnings.push('The default regime is used. Eligible deductions and exemptions outside the default-regime rules are not deducted.');

  return {
    taxYear,
    ruleSetId: rules.ruleSetId,
    law: rules.law,
    regime: 'default',
    taxpayerType,
    currency: 'INR',
    inputs: {
      salaryIncome,
      businessProfit,
      interestIncome,
      otherIncome,
      specialRateIncome,
      tds,
      advanceTax,
      selfAssessmentTax,
    },
    ordinaryGrossIncome: Math.round(ordinaryGrossIncome),
    standardDeduction: Math.round(salaryStandardDeduction),
    taxableIncome,
    taxBeforeRebate: Math.round(taxBeforeRebate),
    rebate: Math.round(rebate),
    marginalRelief: Math.round(marginalRelief),
    taxAfterRebate: Math.round(taxAfterRebate),
    cess: Math.round(cess),
    totalTax,
    taxesPaid,
    balance: Math.round(balance),
    balanceLabel: balance > 0 ? 'estimated payable' : balance < 0 ? 'potential refund' : 'no balance due',
    slabBreakdown: slabResult.breakdown,
    isCompleteEstimate: unsupported.length === 0 && businessProfit === 0 && supportedTypes.has(taxpayerType) && residency === 'resident',
    unsupported,
    warnings,
    calculatedAt: new Date().toISOString(),
  };
}
