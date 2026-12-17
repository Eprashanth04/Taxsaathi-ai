export function getBenefitCandidates(profile = {}) {
  const salaried = profile.taxpayerType === 'salaried';
  const hasSalary = Number(profile.salaryIncome || 0) > 0;
  const hasBusiness = Number(profile.businessProfit || 0) > 0;

  const candidates = [
    {
      id: 'salary-standard-deduction',
      title: 'Salary standard deduction',
      group: 'Default-regime benefit',
      status: salaried && hasSalary ? 'review' : 'not_applicable',
      description: 'A standard deduction may reduce salary income under the applicable rules. The MVP applies the configured amount automatically in its calculator.',
      action: 'Check your salary figure against Form 16.',
      regime: 'Default and old regime, subject to current-year rules',
    },
    {
      id: 'eligible-investments',
      title: 'Eligible savings and investments',
      group: 'Old-regime review',
      status: 'review',
      description: 'Certain qualifying savings and investments may be deductible if the old regime is validly selected and all statutory conditions are met.',
      action: 'Collect investment statements and proof of payment. Do not assume every investment qualifies.',
      regime: 'Generally old regime; not deducted by this default-regime MVP',
    },
    {
      id: 'health-insurance',
      title: 'Health insurance premiums',
      group: 'Old-regime review',
      status: 'review',
      description: 'Qualifying medical insurance premiums may receive a deduction under applicable conditions and limits.',
      action: 'Check the insured persons, age bands, payment method and premium receipt.',
      regime: 'Generally old regime; eligibility and limits vary',
    },
    {
      id: 'nps-contribution',
      title: 'National Pension System contributions',
      group: 'Regime-specific review',
      status: 'review',
      description: 'Some employer contributions or specific NPS contributions can receive tax treatment subject to conditions. Treatment differs by regime and contribution type.',
      action: 'Separate employer contribution from personal contribution and collect the NPS statement.',
      regime: 'Regime and contribution-type dependent',
    },
    {
      id: 'hra-rent',
      title: 'House Rent Allowance (HRA)',
      group: 'Old-regime review',
      status: salaried && hasSalary ? 'review' : 'not_applicable',
      description: 'An HRA exemption may be available to eligible salaried employees under the old regime, subject to salary structure, rent and location rules.',
      action: 'Keep rent receipts, rental agreement and landlord details where required.',
      regime: 'Generally old regime; not deducted by this default-regime MVP',
    },
    {
      id: 'home-loan',
      title: 'Home-loan interest and principal',
      group: 'Regime-specific review',
      status: 'review',
      description: 'Home-loan tax treatment depends on property use, loan details, regime and statutory conditions.',
      action: 'Collect the lender interest certificate and loan/property details.',
      regime: 'Primarily old-regime review; special cases require review',
    },
    {
      id: 'business-expenses',
      title: 'Genuine business expenses',
      group: 'Business/profession review',
      status: hasBusiness ? 'review' : 'not_applicable',
      description: 'Eligible, documented expenses incurred wholly and exclusively for business may affect taxable business profits, subject to applicable rules.',
      action: 'Maintain invoices, payment evidence and business-purpose notes.',
      regime: 'Business income computation; not a personal deduction checklist',
    },
  ];

  return candidates;
}
