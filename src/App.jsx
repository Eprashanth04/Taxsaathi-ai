import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { api, money, number } from './api';

const NAV = [
  { id: 'overview', label: 'Overview', icon: '◫', group: 'Workspace' },
  { id: 'calculator', label: 'Tax calculator', icon: '▦', group: 'Workspace' },
  { id: 'benefits', label: 'Benefits finder', icon: '✳', group: 'Workspace' },
  { id: 'documents', label: 'Documents', icon: '▤', group: 'Workspace' },
  { id: 'filing', label: 'Prepare return', icon: '⇧', group: 'Workspace' },
  { id: 'history', label: 'Financial history', icon: '↗', group: 'Your data' },
  { id: 'gst', label: 'GST calculator', icon: '₹', group: 'Your data' },
  { id: 'settings', label: 'Settings & security', icon: '⚙', group: 'Your data' },
];

const TAXPAYER_TYPES = [
  ['individual', 'Individual — other income'],
  ['salaried', 'Salaried individual'],
  ['freelancer', 'Freelancer / professional'],
  ['sole_proprietor', 'Sole proprietor'],
  ['partnership', 'Partnership firm'],
  ['llp', 'LLP'],
  ['company', 'Company'],
  ['huf', 'HUF'],
  ['other', 'Other'],
];

const EMPTY_PROFILE = {
  taxpayerType: 'salaried', residency: 'resident', age: 25, taxYear: '2026-27',
  salaryIncome: 0, businessProfit: 0, interestIncome: 0, otherIncome: 0,
  specialRateIncome: 0, tds: 0, advanceTax: 0, selfAssessmentTax: 0,
};

function Icon({ children, className = '' }) {
  return <span className={`icon ${className}`} aria-hidden="true">{children}</span>;
}

function Button({ children, variant = 'primary', size = '', ...props }) {
  return <button className={`button ${variant} ${size}`} {...props}>{children}</button>;
}

function Field({ label, hint, children }) {
  return <label className="field"><span className="field-label">{label}</span>{children}{hint && <span className="field-hint">{hint}</span>}</label>;
}

function NumberField({ label, value, onChange, hint, prefix = '₹' }) {
  return <Field label={label} hint={hint}>
    <div className="number-input"><span>{prefix}</span><input type="number" min="0" step="100" value={value ?? 0} onChange={(e) => onChange(Number(e.target.value))} /></div>
  </Field>;
}

function Pill({ children, tone = 'neutral' }) {
  return <span className={`pill ${tone}`}>{children}</span>;
}

function AuthView({ onLogin, onRegister, busy, error }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('demo@taxsaathi.ai');
  const [password, setPassword] = useState('Demo@12345');
  const submit = (e) => {
    e.preventDefault();
    mode === 'login' ? onLogin(email, password) : onRegister(email, password);
  };
  return <main className="auth-shell">
    <section className="auth-left">
      <div className="brand large"><span className="brand-mark">t<span>·</span></span><span>TaxSaathi <b>AI</b></span></div>
      <div className="auth-copy">
        <Pill tone="purple">Your personal tax workspace</Pill>
        <h1>Make sense of your taxes.<br/><em>Keep more clarity.</em></h1>
        <p>Understand your income, discover tax benefits and prepare your return with a guided, transparent workflow.</p>
        <div className="auth-points">
          <div><span>01</span><b>One financial profile</b><small>Bring your income and tax details together.</small></div>
          <div><span>02</span><b>Personalized checks</b><small>Find possible benefits and missing records.</small></div>
          <div><span>03</span><b>You stay in control</b><small>Review every number before taking action.</small></div>
        </div>
      </div>
      <div className="auth-footer">Built for Indian taxpayers · Tax Year 2026–27</div>
    </section>
    <section className="auth-right">
      <form className="auth-card" onSubmit={submit}>
        <div className="auth-card-heading"><span className="eyebrow">WELCOME TO TAXSAATHI</span><h2>{mode === 'login' ? 'Sign in to your workspace' : 'Create your account'}</h2><p>{mode === 'login' ? 'Your tax picture, organized in one place.' : 'Start with a secure account. You control your financial data.'}</p></div>
        {error && <div className="alert danger">{error}</div>}
        <Field label="Email address"><input className="text-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></Field>
        <Field label="Password" hint={mode === 'register' ? 'Use at least 10 characters.' : undefined}><input className="text-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={mode === 'register' ? 10 : 1} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} /></Field>
        <Button disabled={busy} type="submit">{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'} <span>→</span></Button>
        <div className="auth-switch">{mode === 'login' ? 'New to TaxSaathi?' : 'Already have an account?'} <button type="button" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>{mode === 'login' ? 'Create an account' : 'Sign in'}</button></div>
        {mode === 'login' && <div className="demo-box"><div><b>Explore the MVP</b><small>Sample profile · no real tax data</small></div><button type="button" onClick={() => { setEmail('demo@taxsaathi.ai'); setPassword('Demo@12345'); onLogin('demo@taxsaathi.ai', 'Demo@12345'); }} disabled={busy}>Use demo account <span>↗</span></button></div>}
        <p className="auth-legal">This MVP provides estimates and return-preparation support. It does not submit tax returns or replace professional advice.</p>
      </form>
    </section>
  </main>;
}

function Sidebar({ page, setPage, user, onLogout, mobileOpen, setMobileOpen }) {
  const groups = ['Workspace', 'Your data'];
  return <>
    {mobileOpen && <button className="mobile-scrim" onClick={() => setMobileOpen(false)} aria-label="Close menu" />}
    <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
      <div className="brand"><span className="brand-mark">t<span>·</span></span><span>TaxSaathi <b>AI</b></span></div>
      <div className="workspace-switch"><span className="workspace-avatar">P</span><span><b>Personal workspace</b><small>Tax Year 2026–27</small></span><span className="chevron">⌄</span></div>
      <nav className="side-nav">
        {groups.map((group) => <div className="nav-group" key={group}><div className="nav-heading">{group}</div>{NAV.filter((item) => item.group === group).map((item) => <button key={item.id} className={`nav-item ${page === item.id ? 'active' : ''}`} onClick={() => { setPage(item.id); setMobileOpen(false); }}><Icon>{item.icon}</Icon><span>{item.label}</span>{item.id === 'history' && <span className="nav-dot"/>}</button>)}</div>)}
      </nav>
      <div className="sidebar-bottom">
        <div className="help-card"><div className="help-icon">✦</div><b>Need a little help?</b><p>Explore the tax guide and learn what each number means.</p><button onClick={() => setPage('benefits')}>Explore benefits <span>→</span></button></div>
        <div className="user-card"><div className="user-avatar">{(user?.email || 'U')[0].toUpperCase()}</div><div className="user-meta"><b>{user?.email || 'User'}</b><small>Personal account</small></div><button className="logout-icon" title="Sign out" onClick={onLogout}>↪</button></div>
      </div>
    </aside>
  </>;
}

function Topbar({ title, subtitle, onMenu, user }) {
  return <header className="topbar"><div className="topbar-left"><button className="mobile-menu" onClick={onMenu}>☰</button><div><div className="eyebrow">TAX WORKSPACE / {title.toUpperCase()}</div><h1>{title}</h1><p>{subtitle}</p></div></div><div className="topbar-right"><span className="tax-year-chip"><i/> Tax Year 2026–27</span><button className="avatar-button" title={user?.email}>{(user?.email || 'U')[0].toUpperCase()}</button></div></header>;
}

function StatCard({ label, value, hint, icon, tone = 'violet' }) {
  return <article className="stat-card"><div className="stat-top"><span>{label}</span><span className={`stat-icon ${tone}`}>{icon}</span></div><strong>{value}</strong><small>{hint}</small></article>;
}

function Overview({ profile, result, documents, setPage, historyCount, consent }) {
  const docDone = documents.filter((d) => d.completed).length;
  const docPercent = documents.length ? Math.round(docDone / documents.length * 100) : 0;
  const isBusinessEntity = ['company', 'llp', 'partnership', 'huf', 'other'].includes(profile.taxpayerType);
  return <div className="page-body">
    <section className="welcome-banner"><div className="welcome-orb orb-one"/><div className="welcome-orb orb-two"/><div className="welcome-content"><Pill tone="purple">YOUR TAX SNAPSHOT</Pill><h2>A clearer view of your<br/><em>financial year.</em></h2><p>Keep your income, tax estimate and next steps in one calm workspace.</p><Button onClick={() => setPage('calculator')}>Review tax estimate <span>→</span></Button></div><div className="banner-side"><div className="banner-side-label">TAX RULESET</div><strong>TY 2026–27</strong><small>Income-tax Act, 2025</small><div className="banner-seal">✓</div></div></section>
    <div className="section-heading"><div><span className="eyebrow">AT A GLANCE</span><h2>Your tax overview</h2></div><Pill tone="soft">Estimate · Not filed</Pill></div>
    <div className="stats-grid">
      <StatCard label="Total ordinary income" value={money(result?.ordinaryGrossIncome)} hint="Salary + net business + other income" icon="↗" tone="violet" />
      <StatCard label="Estimated taxable income" value={money(result?.taxableIncome)} hint={`Includes ${money(result?.standardDeduction)} standard deduction`} icon="▤" tone="blue" />
      <StatCard label="Estimated tax" value={money(result?.totalTax)} hint="After rebate and 4% cess, before credits" icon="₹" tone="amber" />
      <StatCard label={result?.balance < 0 ? 'Potential refund' : 'Tax balance'} value={money(Math.abs(result?.balance || 0))} hint={result?.balance < 0 ? 'Tax paid exceeds estimate' : 'After TDS and advance tax'} icon="⌁" tone="green" />
    </div>
    <div className="content-grid two-col">
      <section className="panel tax-breakdown"><div className="panel-heading"><div><span className="eyebrow">TAX POSITION</span><h3>How your estimate adds up</h3></div><button className="text-action" onClick={() => setPage('calculator')}>View details ↗</button></div>
        <div className="breakdown-total"><div><small>Net tax after rebate</small><strong>{money(result?.taxAfterRebate)}</strong></div><div className="breakdown-total-side"><small>Health & education cess</small><b>{money(result?.cess)}</b></div></div>
        <div className="bar-line"><span style={{ width: `${Math.min(100, (result?.taxableIncome || 0) / Math.max(1, result?.ordinaryGrossIncome || 1) * 100)}%` }} /></div>
        <div className="breakdown-rows"><div><span>Gross ordinary income</span><b>{money(result?.ordinaryGrossIncome)}</b></div><div><span>Standard deduction</span><b className="negative">− {money(result?.standardDeduction)}</b></div><div><span>Taxable income</span><b>{money(result?.taxableIncome)}</b></div><div><span>Rebate / marginal relief</span><b className="positive">− {money((result?.rebate || 0) + (result?.marginalRelief || 0))}</b></div><div><span>Tax already paid</span><b>{money(result?.taxesPaid)}</b></div></div>
        {result?.unsupported?.length > 0 && <div className="inline-note warning-note"><span>!</span><div><b>Some tax items need review</b><small>{result.unsupported[0]}</small></div></div>}
        {!result?.isCompleteEstimate && result?.unsupported?.length === 0 && <div className="inline-note warning-note"><span>!</span><div><b>Estimate needs additional review</b><small>{result?.warnings?.[0] || 'Some tax circumstances are outside the MVP ruleset.'}</small></div></div>}
      </section>
      <section className="panel readiness-panel"><div className="panel-heading"><div><span className="eyebrow">FILING PREPARATION</span><h3>Get your documents ready</h3></div><span className="check-ring">{docPercent}%</span></div><div className="readiness-progress"><span style={{ width: `${docPercent}%` }}/></div><p>{docDone} of {documents.length} checklist items completed</p><div className="mini-doc-list">{documents.slice(0, 4).map((doc) => <div key={doc.key}><span className={`mini-check ${doc.completed ? 'done' : ''}`}>{doc.completed ? '✓' : ''}</span><span>{doc.title}</span></div>)}</div><Button variant="secondary" onClick={() => setPage('documents')}>Open document checklist <span>→</span></Button></section>
    </div>
    <div className="content-grid two-col lower-grid">
      <section className="panel insight-panel"><div className="insight-symbol">✦</div><div><span className="eyebrow">TAXSAATHI INSIGHT</span><h3>Make each tax decision with context.</h3><p>Check which benefits may apply to your situation, what proof is needed, and which tax regime needs a closer look.</p><button className="text-action" onClick={() => setPage('benefits')}>Explore potential benefits ↗</button></div></section>
      <section className="panel history-mini"><div className="panel-heading"><div><span className="eyebrow">YOUR FINANCIAL MEMORY</span><h3>History & continuity</h3></div><span className="history-icon">↗</span></div><p>{consent ? `You have ${historyCount} saved financial snapshot${historyCount === 1 ? '' : 's'}.` : 'Historical financial data is off until you explicitly enable it.'}</p><button className="text-action" onClick={() => setPage('history')}>{consent ? 'View saved history' : 'Manage consent'} ↗</button></section>
    </div>
    {isBusinessEntity && <div className="alert warning"><b>Entity filing is not enabled yet.</b> Company, LLP, partnership and HUF calculations are not part of this individual tax engine. Use the GST tool for a basic GST estimate and consult a qualified tax professional for entity tax.</div>}
  </div>;
}

function CalculatorPage({ profile, setProfile, result, onCalculate, busy, error }) {
  const update = (key, value) => setProfile((prev) => ({ ...prev, [key]: value }));
  const breakdown = result?.slabBreakdown?.filter((row) => row.amount > 0) || [];
  return <div className="page-body">
    <div className="page-intro-row"><div><span className="eyebrow">CALCULATION WORKSPACE</span><h2>Tax calculator</h2><p>Enter annual figures. The rules engine calculates an estimate using the selected tax-year ruleset.</p></div><Pill tone="purple">Ruleset {result?.ruleSetId?.split('-').at(-1) || '2026–27'}</Pill></div>
    {error && <div className="alert danger">{error}</div>}
    <div className="content-grid calculator-layout">
      <section className="panel form-panel"><div className="panel-heading"><div><span className="eyebrow">01 / TAXPAYER PROFILE</span><h3>Who is filing?</h3></div><span className="step-number">01</span></div>
        <div className="form-grid">
          <Field label="Taxpayer type"><select value={profile.taxpayerType} onChange={(e) => update('taxpayerType', e.target.value)}>{TAXPAYER_TYPES.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></Field>
          <Field label="Residential status"><select value={profile.residency} onChange={(e) => update('residency', e.target.value)}><option value="resident">Resident</option><option value="non_resident">Non-resident</option><option value="rnor">Resident but not ordinarily resident</option></select></Field>
          <Field label="Age at end of tax year"><input type="number" min="18" max="120" value={profile.age} onChange={(e) => update('age', Number(e.target.value))}/></Field>
          <Field label="Tax year"><select value={profile.taxYear} onChange={(e) => update('taxYear', e.target.value)}><option value="2026-27">2026–27</option></select></Field>
        </div>
        <div className="form-divider"/><div className="panel-heading"><div><span className="eyebrow">02 / ANNUAL INCOME</span><h3>Where does your income come from?</h3></div><span className="step-number">02</span></div>
        <div className="form-grid">
          <NumberField label="Salary / pension income" value={profile.salaryIncome} onChange={(v) => update('salaryIncome', v)} hint="Before standard deduction."/>
          <NumberField label="Net business / professional profit" value={profile.businessProfit} onChange={(v) => update('businessProfit', v)} hint="Enter net profit after your own bookkeeping."/>
          <NumberField label="Interest income" value={profile.interestIncome} onChange={(v) => update('interestIncome', v)} hint="Savings, deposits and similar interest."/>
          <NumberField label="Other ordinary-rate income" value={profile.otherIncome} onChange={(v) => update('otherIncome', v)} hint="Only income taxed at normal slab rates."/>
          <NumberField label="Special-rate income (not calculated)" value={profile.specialRateIncome} onChange={(v) => update('specialRateIncome', v)} hint="For example, capital gains. Triggers a review warning."/>
        </div>
        <div className="form-divider"/><div className="panel-heading"><div><span className="eyebrow">03 / TAX ALREADY PAID</span><h3>Credits and payments</h3></div><span className="step-number">03</span></div>
        <div className="form-grid">
          <NumberField label="TDS / TCS credit" value={profile.tds} onChange={(v) => update('tds', v)}/>
          <NumberField label="Advance tax paid" value={profile.advanceTax} onChange={(v) => update('advanceTax', v)}/>
          <NumberField label="Self-assessment tax paid" value={profile.selfAssessmentTax} onChange={(v) => update('selfAssessmentTax', v)}/>
        </div>
        <div className="form-actions"><span className="save-note">Changes are applied when you calculate.</span><Button onClick={onCalculate} disabled={busy}>{busy ? 'Calculating…' : 'Calculate my tax'} <span>→</span></Button></div>
      </section>
      <aside className="calculator-side">
        <section className="result-card"><div className="result-card-top"><span className="eyebrow">ESTIMATED TAX LIABILITY</span><span className="result-mark">✓</span></div><div className="result-value">{money(result?.totalTax)}</div><p>Under the default tax regime · TY 2026–27</p><div className="result-line"/><div className="result-summary"><div><span>Taxable income</span><b>{money(result?.taxableIncome)}</b></div><div><span>Tax after rebate</span><b>{money(result?.taxAfterRebate)}</b></div><div><span>Cess</span><b>{money(result?.cess)}</b></div><div><span>Tax already paid</span><b>{money(result?.taxesPaid)}</b></div></div><div className="result-balance"><span>{result?.balance < 0 ? 'Potential refund' : 'Estimated balance'}</span><b className={result?.balance < 0 ? 'positive' : ''}>{money(Math.abs(result?.balance || 0))}</b></div><small className="result-disclaimer">Estimate only. Special-rate income and surcharge are not included.</small></section>
        <section className="panel slab-panel"><div className="panel-heading"><div><span className="eyebrow">TAX BREAKDOWN</span><h3>Slab calculation</h3></div></div>{breakdown.length ? breakdown.map((row, index) => <div className="slab-row" key={index}><div><b>{row.to ? `${money(row.from)} – ${money(row.to)}` : `Above ${money(row.from)}`}</b><small>{(row.rate * 100).toFixed(0)}% applied to {money(row.amount)}</small></div><strong>{money(row.tax)}</strong></div>) : <p className="muted-copy">No taxable income in the selected calculation.</p>}</section>
      </aside>
    </div>
    {result?.unsupported?.length > 0 && <div className="alert warning"><b>Specialist review needed</b><ul>{result.unsupported.map((item) => <li key={item}>{item}</li>)}</ul></div>}
    {result?.warnings?.length > 0 && <div className="alert info"><b>Calculation notes</b><ul>{result.warnings.map((item) => <li key={item}>{item}</li>)}</ul></div>}
  </div>;
}

function BenefitsPage({ candidates }) {
  const [filter, setFilter] = useState('all');
  const visible = candidates.filter((item) => filter === 'all' || (filter === 'review' ? item.status === 'review' : item.group === 'Default-regime benefit'));
  return <div className="page-body">
    <div className="page-intro-row"><div><span className="eyebrow">PERSONALIZED REVIEW</span><h2>Benefits finder</h2><p>Potential deductions, exemptions and tax treatments to review. A suggestion is not an eligibility decision.</p></div><Pill tone="amber">Eligibility not verified</Pill></div>
    <div className="notice-card"><div className="notice-icon">✳</div><div><b>Know what may apply before you claim.</b><p>TaxSaathi uses your profile to surface relevant checks. The current calculator uses the default regime, where most common personal deductions are not available. Do not purchase an investment or change your finances solely to obtain a tax deduction.</p></div></div>
    <div className="filter-row"><div><span className="eyebrow">YOUR POTENTIAL BENEFITS</span><h3>{visible.length} areas to review</h3></div><div className="filter-pills"><button className={filter === 'all' ? 'selected' : ''} onClick={() => setFilter('all')}>All checks</button><button className={filter === 'review' ? 'selected' : ''} onClick={() => setFilter('review')}>Needs review</button><button className={filter === 'Default-regime benefit' ? 'selected' : ''} onClick={() => setFilter('Default-regime benefit')}>Default regime</button></div></div>
    <div className="benefit-grid">{visible.map((item, index) => <article className="benefit-card" key={item.id}><div className="benefit-card-top"><span className={`benefit-icon icon-${index % 5}`}>{['₹','＋','♡','↗','⌂'][index % 5]}</span><Pill tone={item.status === 'not_applicable' ? 'neutral' : 'amber'}>{item.status === 'not_applicable' ? 'Not applicable' : 'Review eligibility'}</Pill></div><span className="eyebrow">{item.group}</span><h3>{item.title}</h3><p>{item.description}</p><div className="benefit-action"><b>Next step</b><span>{item.action}</span></div><small className="regime-label">{item.regime}</small></article>)}</div>
    <div className="alert info"><b>Important:</b> Benefit limits, sections and conditions depend on the legal entity, tax year, residential status, selected regime and supporting records. This MVP does not auto-claim deductions or calculate old-regime benefits.</div>
  </div>;
}

function DocumentsPage({ documents, onToggle, busy }) {
  const done = documents.filter((item) => item.completed).length;
  const groups = [...new Set(documents.map((item) => item.group))];
  return <div className="page-body"><div className="page-intro-row"><div><span className="eyebrow">RETURN PREPARATION</span><h2>Document checklist</h2><p>Track the records you have gathered. TaxSaathi does not upload or store your source documents in this MVP.</p></div><Pill tone="purple">{done}/{documents.length} ready</Pill></div>
    <section className="panel documents-panel"><div className="document-progress-top"><div><b>Your preparation progress</b><small>{Math.round(done / Math.max(1, documents.length) * 100)}% complete</small></div><span className="doc-progress-ring">{done}/{documents.length}</span></div><div className="readiness-progress"><span style={{ width: `${done / Math.max(1, documents.length) * 100}%` }}/></div>
      {groups.map((group) => <div className="document-group" key={group}><div className="document-group-title">{group}</div>{documents.filter((item) => item.group === group).map((item) => <label className={`document-item ${item.completed ? 'completed' : ''}`} key={item.key}><input type="checkbox" checked={item.completed} disabled={busy} onChange={(e) => onToggle(item.key, e.target.checked)}/><span className="custom-checkbox">{item.completed ? '✓' : ''}</span><span className="document-text"><b>{item.title}</b><small>{item.detail}</small></span><span className="document-status">{item.completed ? 'Ready' : 'Pending'}</span></label>)}</div>)}
    </section>
    <div className="alert info"><b>Privacy note:</b> Checklist status is saved to your account. Do not upload PAN, Aadhaar, bank statements or tax documents to this demo build. Secure document upload and extraction are planned for a later phase.</div>
  </div>;
}

function FilingPage({ onPrepare, draft, error, busy }) {
  const download = () => {
    if (!draft) return;
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url; anchor.download = `taxsaathi-preparation-${draft.taxYear}.json`; anchor.click(); URL.revokeObjectURL(url);
  };
  return <div className="page-body"><div className="page-intro-row"><div><span className="eyebrow">GUIDED FILING</span><h2>Prepare your return</h2><p>Review your information, prepare a tax summary and export a draft for your own review or a tax professional.</p></div><Pill tone="amber">Not submitted</Pill></div>
    <div className="filing-hero"><div className="filing-hero-copy"><span className="eyebrow">ASSISTED RETURN WORKFLOW</span><h3>From scattered documents<br/>to a reviewed tax draft.</h3><p>TaxSaathi helps organize a preparation summary. You remain in control at every step.</p><Button onClick={onPrepare} disabled={busy}>{busy ? 'Preparing…' : 'Prepare review draft'} <span>→</span></Button></div><div className="filing-steps"><div className="filing-step active"><i>1</i><span><b>Confirm details</b><small>Income and taxpayer profile</small></span></div><div className="filing-step active"><i>2</i><span><b>Check documents</b><small>Proofs and tax credits</small></span></div><div className={`filing-step ${draft ? 'active' : ''}`}><i>3</i><span><b>Review draft</b><small>Verify every amount</small></span></div><div className="filing-step"><i>4</i><span><b>File & e-verify</b><small>Authorized filing route required</small></span></div></div></div>
    {error && <div className="alert danger">{error}</div>}
    {draft && <section className="panel draft-panel"><div className="panel-heading"><div><span className="eyebrow">YOUR PREPARATION SUMMARY</span><h3>Draft generated successfully</h3></div><Pill tone="success">Ready for review</Pill></div><div className="draft-stats"><div><small>Taxable income</small><b>{money(draft.taxEstimate.taxableIncome)}</b></div><div><small>Estimated tax</small><b>{money(draft.taxEstimate.totalTax)}</b></div><div><small>Payment status</small><b>{draft.taxEstimate.balance < 0 ? 'Potential refund' : 'Balance due'}</b></div></div><div className="alert warning"><b>No return has been filed.</b> The exported file is a preparation summary, not an ITR utility file or filing acknowledgement.</div><Button onClick={download}>Download preparation summary <span>↓</span></Button></section>}
    <div className="filing-boundary"><span className="boundary-icon">⌁</span><div><b>Why can't TaxSaathi submit the return yet?</b><p>Live submission requires the product to be onboarded as an authorized e-Return Intermediary (ERI), connect to approved Department APIs, complete security/compliance work and obtain the taxpayer's authorization. Until then, the platform only prepares a reviewable summary.</p><a href="https://www.incometax.gov.in/iec/foportal/help/assissted-filing" target="_blank" rel="noreferrer">Income Tax Department · Assisted filing ↗</a></div></div>
  </div>;
}

function HistoryPage({ consent, entries, profile, onConsent, onSnapshot, onDelete, busy, error }) {
  const latestSnapshot = entries[0]?.snapshot;
  const comparisonRows = latestSnapshot ? [
    ['Salary income', Number(profile.salaryIncome || 0) - Number(latestSnapshot.profile.salaryIncome || 0)],
    ['Business profit', Number(profile.businessProfit || 0) - Number(latestSnapshot.profile.businessProfit || 0)],
    ['Interest income', Number(profile.interestIncome || 0) - Number(latestSnapshot.profile.interestIncome || 0)],
  ] : [];
  return <div className="page-body"><div className="page-intro-row"><div><span className="eyebrow">CONSENT-CONTROLLED DATA</span><h2>Financial history</h2><p>Keep financial snapshots across tax years only when you explicitly enable this feature.</p></div><Pill tone={consent ? 'success' : 'neutral'}>{consent ? 'Memory enabled' : 'Memory off'}</Pill></div>
    <section className="panel consent-panel"><div className="consent-emblem">⌁</div><div className="consent-copy"><span className="eyebrow">YOUR PERMISSION, YOUR CHOICE</span><h3>{consent ? 'Historical financial data is enabled.' : 'Enable financial history?'}</h3><p>When enabled, TaxSaathi can save snapshots of your tax profile and calculated summaries so you can compare your information later. This does not authorize marketing, sharing with third parties or automatic filing.</p><div className="consent-includes"><span>Included in a snapshot</span><div><i>✓</i> Income fields you entered</div><div><i>✓</i> Tax estimate and rule-set version</div><div><i>✓</i> Tax year and saved date</div></div><div className="consent-actions"><Button onClick={() => onConsent(!consent)} disabled={busy} variant={consent ? 'secondary' : 'primary'}>{busy ? 'Updating…' : consent ? 'Turn off & delete history' : 'I consent — enable history'} </Button>{consent && <Button variant="ghost" onClick={onSnapshot} disabled={busy}>Save current snapshot +</Button>}</div><small className="consent-version">Consent notice: history-v1 · You may revoke at any time. Revocation deletes saved financial snapshots.</small></div></section>
    {error && <div className="alert danger">{error}</div>}
    <div className="history-list-header"><div><span className="eyebrow">SAVED SNAPSHOTS</span><h3>{entries.length} saved record{entries.length === 1 ? '' : 's'}</h3></div>{entries.length > 0 && <button className="text-action danger-text" onClick={onDelete}>Delete all history</button>}</div>
    {consent && latestSnapshot && <section className="panel history-compare"><div className="panel-heading"><div><span className="eyebrow">HISTORY-BASED INSIGHT</span><h3>Changes since your latest snapshot</h3></div><Pill tone="soft">Compared with {new Date(entries[0].createdAt).toLocaleDateString('en-IN')}</Pill></div><div className="compare-grid">{comparisonRows.map(([label, difference]) => <div key={label}><small>{label}</small><b className={difference > 0 ? 'compare-up' : difference < 0 ? 'compare-down' : ''}>{difference > 0 ? '+' : difference < 0 ? '−' : ''}{money(Math.abs(difference))}</b><span>{difference === 0 ? 'No change' : difference > 0 ? 'Higher than saved snapshot' : 'Lower than saved snapshot'}</span></div>)}</div><p className="compare-footnote">This comparison uses your current profile against the latest snapshot. Confirm that old information is still relevant before using it in a return.</p></section>}
    {!consent ? <div className="empty-state"><div>◷</div><b>Your history is private by default.</b><p>Enable consent above to start saving financial snapshots.</p></div> : entries.length === 0 ? <div className="empty-state"><div>◷</div><b>No saved snapshots yet.</b><p>Save your current tax profile to create your first record.</p></div> : <div className="history-cards">{entries.map((entry) => <article className="history-card" key={entry.id}><div className="history-calendar"><b>{new Date(entry.createdAt).toLocaleDateString('en-IN', { day: '2-digit' })}</b><small>{new Date(entry.createdAt).toLocaleDateString('en-IN', { month: 'short' })}</small></div><div className="history-card-main"><b>Tax Year {entry.taxYear} snapshot</b><small>Saved {new Date(entry.createdAt).toLocaleString('en-IN')}</small><div className="history-values"><span>Taxable income <b>{money(entry.snapshot.taxSummary.taxableIncome)}</b></span><span>Estimated tax <b>{money(entry.snapshot.taxSummary.totalTax)}</b></span></div></div><Pill tone="success">Saved</Pill></article>)}</div>}
  </div>;
}

function GstPage({ busy, onCalculate, result, error }) {
  const [amount, setAmount] = useState(10000);
  const [rate, setRate] = useState(18);
  const [mode, setMode] = useState('exclusive');
  const [supply, setSupply] = useState('intrastate');
  return <div className="page-body"><div className="page-intro-row"><div><span className="eyebrow">BUSINESS QUICK TOOL</span><h2>GST calculator</h2><p>Estimate GST for an example sale or purchase. Confirm the correct HSN/SAC classification and rate before invoicing.</p></div><Pill tone="purple">Illustrative</Pill></div>
    <div className="gst-layout"><section className="panel gst-form"><div className="panel-heading"><div><span className="eyebrow">GST INPUTS</span><h3>Set up your calculation</h3></div><span className="step-number">₹</span></div><Field label="Amount"><div className="number-input"><span>₹</span><input type="number" min="0" value={amount} onChange={(e) => setAmount(Number(e.target.value))}/></div></Field><Field label="GST rate"><select value={rate} onChange={(e) => setRate(Number(e.target.value))}>{[0, 0.25, 3, 5, 12, 18, 28].map((v) => <option key={v} value={v}>{v}%</option>)}</select></Field><Field label="Amount entered"><select value={mode} onChange={(e) => setMode(e.target.value)}><option value="exclusive">Before GST (exclusive)</option><option value="inclusive">Including GST (inclusive)</option></select></Field><Field label="Supply type"><select value={supply} onChange={(e) => setSupply(e.target.value)}><option value="intrastate">Within state — CGST + SGST</option><option value="interstate">Between states — IGST</option></select></Field><Button onClick={() => onCalculate({ amount, rate, mode, supply })} disabled={busy}>{busy ? 'Calculating…' : 'Calculate GST'} <span>→</span></Button>{error && <div className="alert danger">{error}</div>}</section>
      <section className="gst-result"><span className="eyebrow">ESTIMATED INVOICE BREAKDOWN</span><div className="gst-big">{money(result?.total ?? (mode === 'exclusive' ? amount * (1 + rate / 100) : amount))}</div><small>Total including GST</small><div className="gst-breakdown">{[['Taxable value', result?.taxableValue ?? (mode === 'exclusive' ? amount : amount / (1 + rate / 100))], ['GST amount', result?.gstAmount ?? (mode === 'exclusive' ? amount * rate / 100 : amount - amount / (1 + rate / 100))], ['CGST', result?.cgst ?? (supply === 'intrastate' ? (mode === 'exclusive' ? amount * rate / 200 : (amount - amount / (1 + rate / 100)) / 2) : 0)], ['SGST', result?.sgst ?? (supply === 'intrastate' ? (mode === 'exclusive' ? amount * rate / 200 : (amount - amount / (1 + rate / 100)) / 2) : 0)], ['IGST', result?.igst ?? (supply === 'interstate' ? (mode === 'exclusive' ? amount * rate / 100 : amount - amount / (1 + rate / 100)) : 0)]].map(([label, value]) => <div key={label}><span>{label}</span><b>{money(value)}</b></div>)}</div><p className="gst-note">GST rates are product/service-specific. This calculator does not determine registration eligibility, exemptions, ITC or return liability.</p></section></div>
  </div>;
}

function SettingsPage({ user, meta, consent, onLogout }) {
  return <div className="page-body"><div className="page-intro-row"><div><span className="eyebrow">ACCOUNT CONTROLS</span><h2>Settings & security</h2><p>Review the current ruleset, privacy controls and product boundaries.</p></div><Pill tone="success">Secure session</Pill></div>
    <div className="settings-grid"><section className="panel settings-panel"><div className="setting-icon">◎</div><div><span className="eyebrow">ACCOUNT</span><h3>Account information</h3><p>{user?.email}</p><small>Authenticated session · HttpOnly cookie · Session expires after 12 hours</small></div></section><section className="panel settings-panel"><div className="setting-icon purple">◷</div><div><span className="eyebrow">DATA PERMISSION</span><h3>Historical financial data</h3><p>{consent ? 'Enabled by explicit user consent.' : 'Off — no history snapshots are retained.'}</p><small>Revoking consent deletes stored history snapshots.</small></div></section><section className="panel settings-panel wide"><div className="setting-icon blue">§</div><div><span className="eyebrow">TAX RULES</span><h3>{meta?.rules?.ruleSetId || 'India · TY 2026–27'}</h3><p>{meta?.rules?.law || 'Income-tax Act, 2025'} · {meta?.rules?.section || 'Section 202'}</p><small>Rules verified {meta?.rules?.verifiedAt || '—'}. A new tax year must use a separately versioned rule set.</small>{meta?.rules?.sources?.map((source) => <a className="source-link" key={source.url} href={source.url} target="_blank" rel="noreferrer">{source.title} ↗</a>)}</div></section></div>
    <div className="alert warning"><b>Before production launch</b><ul><li>Replace the local demonstration storage and seed account with managed infrastructure, production authentication and encryption/key management.</li><li>Complete privacy, security, tax-professional and legal review; implement rights and retention workflows under applicable Indian law.</li><li>Obtain the appropriate ERI authorization and complete approved filing API integration before enabling submission.</li></ul></div><Button variant="secondary" onClick={onLogout}>Sign out of TaxSaathi <span>↪</span></Button>
  </div>;
}

export default function App() {
  const [user, setUser] = useState(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [page, setPage] = useState('overview');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [result, setResult] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [benefits, setBenefits] = useState([]);
  const [consent, setConsent] = useState(false);
  const [history, setHistory] = useState([]);
  const [meta, setMeta] = useState(null);
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [pageError, setPageError] = useState('');
  const [gstResult, setGstResult] = useState(null);
  const [toast, setToast] = useState('');

  const loadWorkspace = useCallback(async () => {
    const [profileData, docData, benefitData, consentData, metaData] = await Promise.all([
      api('/profile'), api('/documents'), api('/benefits'), api('/consents'), api('/meta'),
    ]);
    const p = profileData.profile || EMPTY_PROFILE;
    setProfile(p); setDocuments(docData.documents || []); setBenefits(benefitData.candidates || []); setMeta(metaData);
    const historyConsent = consentData.consents?.find((c) => c.purpose === 'historical_financial_data')?.granted || false;
    setConsent(historyConsent);
    const tax = await api('/tax/calculate', { method: 'POST', body: p });
    setResult(tax.result);
    const historyData = await api('/history');
    setHistory(historyData.entries || []);
  }, []);

  useEffect(() => {
    api('/auth/me').then(async (data) => { setUser(data.user); await loadWorkspace(); }).catch(() => setUser(null));
  }, [loadWorkspace]);

  const showToast = (message) => { setToast(message); window.setTimeout(() => setToast(''), 3000); };

  const authenticate = async (mode, email, password) => {
    setAuthBusy(true); setAuthError('');
    try {
      const data = await api(`/auth/${mode}`, { method: 'POST', body: { email, password } });
      setUser(data.user); await loadWorkspace(); setPage('overview');
    } catch (error) { setAuthError(error.message); }
    finally { setAuthBusy(false); }
  };
  const logout = async () => {
    try { await api('/auth/logout', { method: 'POST' }); } catch { /* Session may already have expired. */ }
    setUser(null); setProfile(EMPTY_PROFILE); setResult(null); setDraft(null); setPage('overview');
  };

  const calculate = async () => {
    setBusy(true); setPageError('');
    try {
      const saved = await api('/profile', { method: 'PUT', body: profile });
      setProfile(saved.profile);
      const data = await api('/tax/calculate', { method: 'POST', body: saved.profile });
      setResult(data.result); setDraft(null); showToast('Tax estimate updated.');
    } catch (error) { setPageError(error.message); }
    finally { setBusy(false); }
  };

  const toggleDocument = async (key, completed) => {
    setBusy(true); setPageError('');
    try {
      await api(`/documents/${key}`, { method: 'PUT', body: { completed } });
      setDocuments((prev) => prev.map((doc) => doc.key === key ? { ...doc, completed } : doc));
    } catch (error) { setPageError(error.message); }
    finally { setBusy(false); }
  };

  const updateConsent = async (granted) => {
    setBusy(true); setPageError('');
    try {
      await api('/consents', { method: 'POST', body: { purpose: 'historical_financial_data', granted, noticeVersion: granted ? 'history-v1' : '' } });
      setConsent(granted);
      if (!granted) setHistory([]);
      else showToast('Consent saved. You can now save a financial snapshot.');
    } catch (error) { setPageError(error.message); }
    finally { setBusy(false); }
  };

  const saveSnapshot = async () => {
    setBusy(true); setPageError('');
    try { await api('/profile', { method: 'PUT', body: profile }); await api('/history/snapshot', { method: 'POST', body: {} }); const data = await api('/history'); setHistory(data.entries || []); showToast('Financial snapshot saved.'); }
    catch (error) { setPageError(error.message); }
    finally { setBusy(false); }
  };

  const deleteHistory = async () => {
    if (!window.confirm('Delete all saved historical financial snapshots? This cannot be undone.')) return;
    setBusy(true);
    try { await api('/history', { method: 'DELETE' }); setHistory([]); showToast('Saved financial history deleted.'); }
    catch (error) { setPageError(error.message); }
    finally { setBusy(false); }
  };

  const prepareFiling = async () => {
    setBusy(true); setPageError('');
    try {
      await api('/profile', { method: 'PUT', body: profile });
      const data = await api('/filing/prepare', { method: 'POST', body: {} });
      setDraft(data.draft); showToast('Preparation summary generated.');
    } catch (error) { setPageError(error.message); }
    finally { setBusy(false); }
  };

  const calculateGst = async (inputs) => {
    setBusy(true); setPageError('');
    try { const data = await api('/gst/calculate', { method: 'POST', body: inputs }); setGstResult(data.result); }
    catch (error) { setPageError(error.message); }
    finally { setBusy(false); }
  };

  const current = useMemo(() => NAV.find((item) => item.id === page), [page]);
  const subtitles = {
    overview: 'A simple summary of your current tax picture.', calculator: 'Estimate your tax with a versioned Indian ruleset.',
    benefits: 'Discover what may apply to your situation.', documents: 'Keep the records for your return in one checklist.',
    filing: 'Prepare a return summary with a review-first workflow.', history: 'Your financial history stays off unless you opt in.',
    gst: 'A quick GST estimate for business transactions.', settings: 'Privacy, tax rules and account controls.',
  };

  if (!user) return <AuthView busy={authBusy} error={authError} onLogin={(email, password) => authenticate('login', email, password)} onRegister={(email, password) => authenticate('register', email, password)} />;

  return <div className="app-shell">
    <Sidebar page={page} setPage={(next) => { setPage(next); setPageError(''); }} user={user} onLogout={logout} mobileOpen={mobileOpen} setMobileOpen={setMobileOpen}/>
    <main className="main-area"><Topbar title={current?.label || 'Overview'} subtitle={subtitles[page]} onMenu={() => setMobileOpen(true)} user={user}/>
      {page === 'overview' && <Overview profile={profile} result={result} documents={documents} setPage={setPage} historyCount={history.length} consent={consent}/>}
      {page === 'calculator' && <CalculatorPage profile={profile} setProfile={setProfile} result={result} onCalculate={calculate} busy={busy} error={pageError}/>}
      {page === 'benefits' && <BenefitsPage candidates={benefits}/>}
      {page === 'documents' && <DocumentsPage documents={documents} onToggle={toggleDocument} busy={busy}/>}
      {page === 'filing' && <FilingPage onPrepare={prepareFiling} draft={draft} error={pageError} busy={busy}/>}
      {page === 'history' && <HistoryPage consent={consent} entries={history} profile={profile} onConsent={updateConsent} onSnapshot={saveSnapshot} onDelete={deleteHistory} busy={busy} error={pageError}/>}
      {page === 'gst' && <GstPage busy={busy} onCalculate={calculateGst} result={gstResult} error={pageError}/>}
      {page === 'settings' && <SettingsPage user={user} meta={meta} consent={consent} onLogout={logout}/>}
      <footer className="app-footer"><span>© 2026 TaxSaathi AI · Product MVP 0.1.0</span><span><i/> Your tax information stays under your control</span></footer>
    </main>
    {toast && <div className="toast"><span>✓</span>{toast}</div>}
  </div>;
}
