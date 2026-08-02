'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useSession } from 'next-auth/react';
import { WorkspaceShell } from '@/components/ledger-ui';
import { useDebtStore } from '@/components/debt-store';
import { useEntity } from '@/components/entity/entity-provider';
import {
  debtsToLiabilities,
  ISSUE_LABELS,
  type CreditReportAnalysis,
  type PotentialIssueFinding,
  type Tradeline,
} from '@/domain/credit-report';
import { formatUsd } from '@/domain/finance';
import { isAuthenticatedStatus } from '@/lib/client-persist';
import type { CreditEstimate, PaydownScenario } from '@platform/credit-score';
import type { DisputeLetterDraft } from '@/domain/dispute-letter';
import type { ExplainedAuthority, LegalFinding } from '@/domain/legal/legal-engine';

type ExplainedFinding = LegalFinding & { authorities: ExplainedAuthority[] };

type Tab = 'overview' | 'report' | 'simulate' | 'dispute';

export function CreditWorkspace() {
  const { status } = useSession();
  const canPersist = isAuthenticatedStatus(status);
  const { debts } = useDebtStore();
  const { entity } = useEntity();

  const [tab, setTab] = useState<Tab>('overview');
  const [estimate, setEstimate] = useState<CreditEstimate | null>(null);
  const [simulation, setSimulation] = useState<PaydownScenario | null>(null);
  const [analysis, setAnalysis] = useState<CreditReportAnalysis | null>(null);
  const [paydown, setPaydown] = useState(500);
  const [targetAccountId, setTargetAccountId] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploadName, setUploadName] = useState<string | null>(null);
  const [legalFindings, setLegalFindings] = useState<ExplainedFinding[]>([]);
  const [assertedFacts, setAssertedFacts] = useState<Record<string, Record<string, boolean>>>({});

  const liabilityAccounts = useMemo(() => {
    if (analysis?.tradelines.length) {
      return analysis.tradelines.map((t) => ({
        id: t.id,
        name: t.creditorName,
        balance: t.balance ?? 0,
        limit: t.creditLimit ?? null,
      }));
    }
    return debts.map((d) => ({
      id: d.id,
      name: d.name,
      balance: d.balance,
      limit: null as number | null,
    }));
  }, [analysis, debts]);

  async function loadEstimate(opts?: {
    paydownUsd?: number;
    accountId?: string;
    useDemo?: boolean;
  }) {
    setBusy(true);
    setError(null);
    try {
      const fromDebts = debtsToLiabilities(debts);
      const useDemo = opts?.useDemo ?? (!analysis && fromDebts.length === 0);
      const accounts = analysis
        ? analysis.tradelines.map((t) => ({
            id: t.id,
            name: t.creditorName,
            kind: /revolving|credit/i.test(t.accountType)
              ? ('credit_card' as const)
              : /mortgage/i.test(t.accountType)
                ? ('mortgage' as const)
                : /auto/i.test(t.accountType)
                  ? ('auto' as const)
                  : ('other' as const),
            balance: t.balance ?? 0,
            limit: t.creditLimit ?? null,
            pastDue: (t.pastDueAmount ?? 0) > 0,
          }))
        : fromDebts;

      const res = await fetch('/api/credit/estimate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          useDemo,
          accounts: useDemo ? undefined : accounts,
          paydownUsd: opts?.paydownUsd,
          accountId: opts?.accountId || undefined,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        estimate?: CreditEstimate;
        simulation?: PaydownScenario;
      };
      if (!res.ok || !data.ok || !data.estimate) {
        setError(data.error ?? 'Estimate failed');
        return;
      }
      setEstimate(data.estimate);
      setSimulation(data.simulation ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Request failed');
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    void loadEstimate();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initial load
  }, []);

  useEffect(() => {
    if (!canPersist) return;
    void fetch('/api/credit/report')
      .then((r) => r.json())
      .then((data: { report?: { filename?: string; analysis?: CreditReportAnalysis } }) => {
        if (!data.report?.analysis) return;
        setAnalysis(data.report.analysis);
        setEstimate(data.report.analysis.estimate);
        setUploadName(data.report.filename ?? null);
      })
      .catch(() => undefined);
  }, [canPersist]);

  useEffect(() => {
    if (analysis || debts.length) void loadEstimate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analysis, debts.length]);

  useEffect(() => {
    if (!canPersist || !analysis?.tradelines.length) {
      setLegalFindings([]);
      return;
    }
    const tradelines = analysis.tradelines.map((t) => ({
      id: t.id,
      dofd: t.dateOfFirstDelinquency,
      lastActivity: t.lastActivityDate,
      isDerogatory: t.remarks.some((r) => /collection|charge_off|late/i.test(r)),
      recordType: /bankrupt/i.test(t.accountType) ? 'bankruptcy' : undefined,
      creditLimit: t.creditLimit,
      balance: t.balance,
    }));
    void fetch('/api/credit/legal', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ tradelines, asserted: assertedFacts }),
    })
      .then((r) => r.json())
      .then((data: { findings?: ExplainedFinding[] }) => setLegalFindings(data.findings ?? []))
      .catch(() => setLegalFindings([]));
  }, [analysis, assertedFacts, canPersist]);

  async function onUploadPdf(file: File | null) {
    if (!file) return;
    if (!canPersist) {
      window.location.href = '/login?callbackUrl=/workspace/credit';
      return;
    }
    setBusy(true);
    setError(null);
    setUploadName(file.name);
    try {
      const body = new FormData();
      body.set('file', file);
      // Credit reports are table-heavy. Force Adobe OCR -> Extract when configured;
      // native text alone often preserves words but loses field relationships.
      body.set('mode', 'both');
      const res = await fetch('/api/pdf/extract', { method: 'POST', body });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        text?: string;
        documentType?: string;
        pipeline?: string[];
        creditAnalysis?: CreditReportAnalysis;
      };
      if (!res.ok || !data.ok) {
        const pipe = data.pipeline?.length ? ` [${data.pipeline.join(' → ')}]` : '';
        throw new Error(`${data.error ?? 'Extract failed'}${pipe}`);
      }

      if (!data.text?.trim()) {
        throw new Error(
          'OCR returned no text. Keep this tab open longer on re-upload — 100+ page Equifax scans often need several minutes.',
        );
      }

      const saved = await fetch('/api/credit/report', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ text: data.text, filename: file.name }),
      });
      const savedData = (await saved.json()) as {
        ok?: boolean;
        analysis?: CreditReportAnalysis;
        error?: string;
      };
      if (!saved.ok || !savedData.analysis) {
        throw new Error(
          savedData.error ??
            'Accounts were not recognized after OCR. Nothing was saved — re-upload and wait for Adobe OCR to finish.',
        );
      }
      const next = savedData.analysis;
      if (!next.tradelines.length) {
        throw new Error(
          'OCR finished but no credit accounts were recognized. Use the official bureau download (not a print-to-PDF screenshot).',
        );
      }
      setAnalysis(next);
      setEstimate(next.estimate);
      setTab('report');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <WorkspaceShell title="Credit — health estimate & disputes">
      <p className="muted" style={{ marginTop: 0 }}>
        <span className="entity-key" data-t={entity.entityType}>
          {entity.entityKey}
        </span>{' '}
        {entity.displayName} · <Link href="/workspace/hub">Change entity</Link>
      </p>
      <p className="muted">
        Upload your own credit-report PDF from{' '}
        <a href="https://www.annualcreditreport.com" target="_blank" rel="noreferrer">
          AnnualCreditReport.com
        </a>
        . LedgerLens estimates educational credit health, flags items for factual review, and drafts
        dispute letters — <strong>not an official FICO or bureau score</strong>.
      </p>

      <div className="docs-local-nav" role="tablist" aria-label="Credit sections">
        {(
          [
            ['overview', 'Overview'],
            ['report', 'Report & review'],
            ['simulate', 'Payoff impact'],
            ['dispute', 'Dispute letter'],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      {error ? <p style={{ color: 'var(--danger)' }}>{error}</p> : null}
      {busy ? <p className="muted">Working…</p> : null}

      {tab === 'overview' ? (
        <OverviewPanel
          estimate={estimate}
          analysis={analysis}
          uploadName={uploadName}
          canPersist={canPersist}
          busy={busy}
          onUpload={onUploadPdf}
          onUseDemo={() => void loadEstimate({ useDemo: true })}
          debtCount={debts.length}
        />
      ) : null}

      {tab === 'report' ? (
        <ReportPanel
          analysis={analysis}
          legalFindings={legalFindings}
          assertedFacts={assertedFacts}
          onAssertFact={(tradelineId, key, checked) =>
            setAssertedFacts((current) => ({
              ...current,
              [tradelineId]: { ...current[tradelineId], [key]: checked },
            }))
          }
          onSelectDispute={() => setTab('dispute')}
        />
      ) : null}

      {tab === 'simulate' ? (
        <SimulatePanel
          estimate={estimate}
          simulation={simulation}
          paydown={paydown}
          setPaydown={setPaydown}
          accounts={liabilityAccounts}
          targetAccountId={targetAccountId}
          setTargetAccountId={setTargetAccountId}
          busy={busy}
          onRun={() =>
            void loadEstimate({
              paydownUsd: paydown,
              accountId: targetAccountId || undefined,
              useDemo: !analysis && debts.length === 0,
            })
          }
        />
      ) : null}

      {tab === 'dispute' ? <DisputePanel analysis={analysis} canPersist={canPersist} /> : null}

      <p className="muted" style={{ marginTop: '1.5rem', fontSize: '0.85rem' }}>
        Related: <Link href="/workspace/documents">Documents</Link> ·{' '}
        <Link href="/workspace/debt">Debt payoff</Link> ·{' '}
        <Link href="/workspace/plaid">Bank link</Link>
      </p>
    </WorkspaceShell>
  );
}

function OverviewPanel({
  estimate,
  analysis,
  uploadName,
  canPersist,
  busy,
  onUpload,
  onUseDemo,
  debtCount,
}: {
  estimate: CreditEstimate | null;
  analysis: CreditReportAnalysis | null;
  uploadName: string | null;
  canPersist: boolean;
  busy: boolean;
  onUpload: (f: File | null) => void;
  onUseDemo: () => void;
  debtCount: number;
}) {
  return (
    <div className="docs-grid">
      <div className="panel docs-panel">
        <h2>LedgerLens Credit Health Estimate</h2>
        {estimate ? (
          <>
            <p style={{ fontSize: '2.5rem', margin: '0.5rem 0' }}>
              <strong>
                {Math.max(300, estimate.score - 30)}–{Math.min(850, estimate.score + 30)}
              </strong>
              <span className="muted" style={{ fontSize: '1rem' }}>
                {' '}
                educational range · {estimate.band.replace('_', ' ')}
              </span>
            </p>
            <p className="muted">
              Utilization {(estimate.utilization * 100).toFixed(0)}% ·{' '}
              {formatUsd(estimate.totalBalance)} / {formatUsd(estimate.totalLimit)} revolving
            </p>
            <ul>
              {estimate.factors.map((f) => (
                <li key={f.id}>
                  <strong>{f.id.replace(/_/g, ' ')}</strong> ({(f.weight * 100).toFixed(0)}%) —{' '}
                  {f.score.toFixed(0)}/100
                  <div className="muted">{f.detail}</div>
                </li>
              ))}
            </ul>
            <p className="muted" style={{ fontSize: '0.85rem' }}>
              {estimate.disclaimer}
            </p>
          </>
        ) : (
          <p className="muted">No estimate yet.</p>
        )}
      </div>

      <div className="panel">
        <h2>Import credit report</h2>
        <p className="muted">
          PDF only. Scanned Equifax/Experian/TransUnion reports run through Adobe OCR (can take
          several minutes for 100+ pages), then tradeline parsing fills Overview, Report &amp;
          review, Payoff impact, and Dispute letter.
        </p>
        <input
          type="file"
          accept="application/pdf,.pdf"
          disabled={!canPersist || busy}
          onChange={(e) => onUpload(e.target.files?.[0] ?? null)}
        />
        {busy ? (
          <p className="muted" style={{ marginTop: '0.5rem' }}>
            Running Adobe OCR + extract… keep this tab open. Large credit reports often need 3–10
            minutes.
          </p>
        ) : null}
        {!canPersist ? <p className="muted">Sign in to upload and keep report metadata.</p> : null}
        {uploadName ? (
          <p className="muted" style={{ marginTop: '0.5rem' }}>
            Last file: {uploadName}
            {analysis ? ` · ${analysis.bureau} · ${analysis.tradelines.length} accounts` : ''}
          </p>
        ) : null}
        {analysis ? (
          <p>
            {analysis.potentialIssues.length} item(s) need factual review · completeness{' '}
            {Math.round(analysis.metrics.reportCompleteness * 100)}%
          </p>
        ) : null}
        <div className="cta-row" style={{ marginTop: '1rem' }}>
          <button type="button" className="btn" onClick={onUseDemo}>
            Load demo estimate
          </button>
          {debtCount > 0 ? (
            <span className="muted">{debtCount} debt account(s) also feed the estimate</span>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ReportPanel({
  analysis,
  legalFindings,
  assertedFacts,
  onAssertFact,
  onSelectDispute,
}: {
  analysis: CreditReportAnalysis | null;
  legalFindings: ExplainedFinding[];
  assertedFacts: Record<string, Record<string, boolean>>;
  onAssertFact: (tradelineId: string, key: string, checked: boolean) => void;
  onSelectDispute: () => void;
}) {
  if (!analysis) {
    return (
      <div className="panel">
        <p className="muted">Upload a credit-report PDF on Overview to populate this tab.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="panel" style={{ marginBottom: '1rem' }}>
        <h2 style={{ marginTop: 0 }}>
          {analysis.bureau} report
          {analysis.reportDate ? ` · ${analysis.reportDate}` : ''}
        </h2>
        <p className="muted">
          {analysis.metrics.totalAccounts} accounts · util{' '}
          {(analysis.metrics.utilizationOverall * 100).toFixed(0)}% ·{' '}
          {analysis.metrics.collectionCount} collection(s) · {analysis.potentialIssues.length}{' '}
          review candidate(s)
        </p>
        {analysis.warnings.map((w) => (
          <p key={w} className="muted">
            {w}
          </p>
        ))}
      </div>

      <h3>Items requiring factual review</h3>
      {!analysis.potentialIssues.length ? (
        <p className="muted">
          No automatic review candidates. You can still dispute facts you know are wrong.
        </p>
      ) : (
        analysis.potentialIssues.map((issue) => (
          <IssueCard key={issue.id} issue={issue} tradelines={analysis.tradelines} />
        ))
      )}

      {legalFindings.length ? (
        <section aria-labelledby="legal-findings-title" style={{ marginTop: '1.5rem' }}>
          <h3 id="legal-findings-title">Law-linked observations</h3>
          <p className="muted">
            Deterministic comparisons against the reported data. These are review prompts, not
            findings that anyone broke the law.
          </p>
          {legalFindings.map((finding) => (
            <div
              className="panel"
              key={`${finding.tradelineId}-${finding.ruleCode}`}
              style={{ marginBottom: '0.75rem' }}
            >
              <strong>{finding.headline}</strong>
              {finding.authorities.map((authority) => (
                <details key={authority.id} style={{ marginTop: '0.6rem' }}>
                  <summary>
                    {authority.citation} · {authority.heading}
                  </summary>
                  {authority.plain ? <p>{authority.plain}</p> : null}
                  {authority.whenItMatters ? (
                    <p className="muted">{authority.whenItMatters}</p>
                  ) : null}
                  {authority.sourceUrl ? (
                    <a href={authority.sourceUrl} target="_blank" rel="noreferrer">
                      Official source
                    </a>
                  ) : null}
                  <span className="muted" style={{ marginLeft: '0.5rem', fontSize: '0.75rem' }}>
                    text hash {authority.contentHash}
                  </span>
                </details>
              ))}
              {finding.missingFacts.length ? (
                <fieldset style={{ marginTop: '0.75rem' }}>
                  <legend>Facts only you can confirm</legend>
                  {finding.missingFacts.map((fact) => (
                    <label
                      key={fact.key}
                      style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(assertedFacts[finding.tradelineId]?.[fact.key])}
                        onChange={(event) =>
                          onAssertFact(finding.tradelineId, fact.key, event.target.checked)
                        }
                      />
                      <span>
                        {fact.label}
                        {fact.evidencePrompt ? ` — ${fact.evidencePrompt}` : ''}
                      </span>
                    </label>
                  ))}
                </fieldset>
              ) : null}
              <p className="muted" style={{ marginBottom: 0 }}>
                {finding.letterEligible
                  ? 'Required facts supplied; eligible to use as supporting context.'
                  : 'Letter use remains locked until required facts are supplied.'}
              </p>
            </div>
          ))}
        </section>
      ) : null}

      <h3 style={{ marginTop: '1.5rem' }}>Tradelines</h3>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Creditor</th>
              <th>Account</th>
              <th>Type</th>
              <th>Balance</th>
              <th>Limit</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {analysis.tradelines.map((t) => (
              <tr key={t.id}>
                <td>{t.creditorName}</td>
                <td>{t.accountNumberMasked}</td>
                <td>{t.accountType}</td>
                <td>{t.balance != null ? formatUsd(t.balance) : '—'}</td>
                <td>{t.creditLimit != null ? formatUsd(t.creditLimit) : '—'}</td>
                <td>{t.paymentStatus ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button
        type="button"
        className="btn btn-primary"
        style={{ marginTop: '1rem' }}
        onClick={onSelectDispute}
      >
        Draft a dispute letter
      </button>
    </div>
  );
}

function IssueCard({
  issue,
  tradelines,
}: {
  issue: PotentialIssueFinding;
  tradelines: Tradeline[];
}) {
  const t = tradelines.find((x) => x.id === issue.tradelineId);
  return (
    <div className="panel" style={{ marginBottom: '0.75rem' }}>
      <strong>{ISSUE_LABELS[issue.type]}</strong>
      <p style={{ margin: '0.35rem 0' }}>{issue.explanation}</p>
      <p className="muted" style={{ margin: 0 }}>
        {issue.plainLanguageLaw}
      </p>
      <p className="muted" style={{ fontSize: '0.8rem' }}>
        {issue.citation}
        {t ? ` · Source: ${t.creditorName}` : ''}
      </p>
    </div>
  );
}

function SimulatePanel({
  estimate,
  simulation,
  paydown,
  setPaydown,
  accounts,
  targetAccountId,
  setTargetAccountId,
  busy,
  onRun,
}: {
  estimate: CreditEstimate | null;
  simulation: PaydownScenario | null;
  paydown: number;
  setPaydown: (n: number) => void;
  accounts: Array<{ id: string; name: string; balance: number; limit: number | null }>;
  targetAccountId: string;
  setTargetAccountId: (id: string) => void;
  busy: boolean;
  onRun: () => void;
}) {
  return (
    <div className="panel">
      <h2>Payoff impact (educational)</h2>
      <p className="muted">
        Shows how paying down revolving balances may move the LedgerLens estimate. Does not predict
        lender decisions or official score points.
      </p>
      <label className="muted" htmlFor="target-account">
        Focus account (optional)
      </label>
      <select
        id="target-account"
        value={targetAccountId}
        onChange={(e) => setTargetAccountId(e.target.value)}
        style={{ display: 'block', marginBottom: '0.75rem' }}
      >
        <option value="">Highest utilization first</option>
        {accounts.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name} · {formatUsd(a.balance)}
            {a.limit != null ? ` / ${formatUsd(a.limit)}` : ''}
          </option>
        ))}
      </select>
      <label className="muted" htmlFor="paydown">
        Amount to apply ($)
      </label>
      <div className="cta-row" style={{ marginTop: '0.5rem' }}>
        <input
          id="paydown"
          type="number"
          min={0}
          step={100}
          value={paydown}
          onChange={(e) => setPaydown(Number(e.target.value))}
        />
        <button type="button" className="btn btn-primary" disabled={busy} onClick={onRun}>
          Simulate
        </button>
      </div>
      {simulation ? (
        <div style={{ marginTop: '1rem' }}>
          <p>
            Estimate {simulation.before.score} → <strong>{simulation.after.score}</strong>{' '}
            <span className="muted">
              ({simulation.scoreDelta >= 0 ? '+' : ''}
              {simulation.scoreDelta})
            </span>
          </p>
          <p className="muted">
            Util {(simulation.utilizationBefore * 100).toFixed(0)}% →{' '}
            {(simulation.utilizationAfter * 100).toFixed(0)}%
          </p>
        </div>
      ) : estimate ? (
        <p className="muted" style={{ marginTop: '1rem' }}>
          Current estimate {estimate.score}. Run a simulation to compare.
        </p>
      ) : null}
    </div>
  );
}

function DisputePanel({
  analysis,
  canPersist,
}: {
  analysis: CreditReportAnalysis | null;
  canPersist: boolean;
}) {
  const [selectedTradelineId, setSelectedTradelineId] = useState(analysis?.tradelines[0]?.id ?? '');
  const selectedTradeline =
    analysis?.tradelines.find((tradeline) => tradeline.id === selectedTradelineId) ??
    analysis?.tradelines[0];
  const selectedIssue =
    analysis?.potentialIssues.find((issue) => issue.tradelineId === selectedTradeline?.id) ??
    analysis?.potentialIssues[0];
  const [consumerName, setConsumerName] = useState('');
  const [consumerAddress, setConsumerAddress] = useState('');
  const [accountName, setAccountName] = useState(selectedTradeline?.creditorName ?? '');
  const [masked, setMasked] = useState(selectedTradeline?.accountNumberMasked ?? '****');
  const [disputedField, setDisputedField] = useState('payment status');
  const [reportedValue, setReportedValue] = useState(selectedTradeline?.paymentStatus ?? '');
  const [claimed, setClaimed] = useState('');
  const [explanation, setExplanation] = useState(selectedIssue?.explanation ?? '');
  const [recipientType, setRecipientType] = useState<'credit_bureau' | 'furnisher'>(
    'credit_bureau',
  );
  const [evidence, setEvidence] = useState('Account statement');
  const [attestation, setAttestation] = useState(false);
  const [draft, setDraft] = useState<DisputeLetterDraft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [lawCards, setLawCards] = useState<
    Array<{
      citation: string;
      heading: string;
      plain: string | null;
      whenItMatters: string | null;
      sourceUrl: string;
    }>
  >([]);

  useEffect(() => {
    if (!selectedTradelineId && analysis?.tradelines[0]?.id) {
      setSelectedTradelineId(analysis.tradelines[0].id);
    }
  }, [analysis, selectedTradelineId]);

  useEffect(() => {
    if (selectedTradeline) {
      setAccountName(selectedTradeline.creditorName);
      setMasked(selectedTradeline.accountNumberMasked);
      setReportedValue(selectedTradeline.paymentStatus || String(selectedTradeline.balance ?? ''));
    }
    setExplanation(selectedIssue?.explanation ?? '');
    setDraft(null);
  }, [selectedIssue, selectedTradeline]);

  useEffect(() => {
    if (!selectedIssue?.citation || !canPersist) {
      setLawCards([]);
      return;
    }
    let cancelled = false;
    void fetch(`/api/credit/legal?citation=${encodeURIComponent(selectedIssue.citation)}`)
      .then((r) => r.json())
      .then((data: { explanations?: typeof lawCards }) => {
        if (!cancelled) setLawCards(data.explanations ?? []);
      })
      .catch(() => {
        if (!cancelled) setLawCards([]);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedIssue?.citation, canPersist]);

  async function generate() {
    if (!canPersist) {
      window.location.href = '/login?callbackUrl=/workspace/credit';
      return;
    }
    setBusy(true);
    setError(null);
    setDraft(null);
    try {
      const res = await fetch('/api/credit/dispute-letter', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          recipientType,
          consumerName,
          consumerAddress,
          reportBureau: analysis?.bureau ?? 'Credit reporting company',
          reportDate: analysis?.reportDate ?? '',
          accountName,
          maskedAccountNumber: masked,
          disputedField,
          reportedValue,
          consumerClaimedValue: claimed || undefined,
          factualExplanation: explanation,
          requestedAction: 'investigate',
          supportingDocuments: evidence
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          issue: selectedIssue?.type,
          attestation,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        draft?: DisputeLetterDraft;
      };
      if (!res.ok || !data.ok || !data.draft) {
        setError(data.error ?? 'Could not generate letter');
        return;
      }
      setDraft(data.draft);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="docs-grid">
      {lawCards.length ? (
        <div className="panel" style={{ gridColumn: '1 / -1' }}>
          <h2>What the cited rules say (reviewed text)</h2>
          <p className="muted">
            Looked up from the pinned corpus — not generated by AI. Observations only; you still
            assert the facts in your own words below.
          </p>
          {lawCards.map((card) => (
            <div
              key={card.citation}
              style={{
                borderTop: '1px solid var(--fog, hsl(var(--border)))',
                paddingTop: '0.65rem',
                marginTop: '0.65rem',
              }}
            >
              <strong>{card.citation}</strong>
              {card.heading ? (
                <div className="muted" style={{ fontSize: '0.85rem' }}>
                  {card.heading}
                </div>
              ) : null}
              {card.plain ? <p style={{ margin: '0.35rem 0' }}>{card.plain}</p> : null}
              {card.whenItMatters ? (
                <p className="muted" style={{ margin: 0, fontSize: '0.85rem' }}>
                  When it matters: {card.whenItMatters}
                </p>
              ) : null}
              {card.sourceUrl ? (
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem' }}>
                  <a href={card.sourceUrl} target="_blank" rel="noreferrer">
                    Source
                  </a>
                </p>
              ) : null}
            </div>
          ))}
        </div>
      ) : null}
      <div className="panel">
        <h2>Fact checklist</h2>
        <p className="muted">
          Answer before sending. Do not dispute solely because an item is negative. Letters that
          claim something is &quot;illegal&quot; or &quot;must be deleted&quot; are blocked.
        </p>
        {analysis?.tradelines.length ? (
          <label>
            Account to dispute
            <select
              value={selectedTradeline?.id ?? ''}
              onChange={(event) => setSelectedTradelineId(event.target.value)}
              style={{ display: 'block', width: '100%' }}
            >
              {analysis.tradelines.map((tradeline) => (
                <option key={tradeline.id} value={tradeline.id}>
                  {tradeline.creditorName} · {tradeline.accountNumberMasked} ·{' '}
                  {tradeline.balance != null ? formatUsd(tradeline.balance) : 'no balance'}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <label>
          Your name
          <input
            value={consumerName}
            onChange={(e) => setConsumerName(e.target.value)}
            style={{ width: '100%' }}
          />
        </label>
        <label>
          Mailing address
          <textarea
            value={consumerAddress}
            onChange={(e) => setConsumerAddress(e.target.value)}
            rows={2}
            style={{ width: '100%' }}
          />
        </label>
        <label>
          Recipient
          <select
            value={recipientType}
            onChange={(e) => setRecipientType(e.target.value as 'credit_bureau' | 'furnisher')}
          >
            <option value="credit_bureau">Credit bureau</option>
            <option value="furnisher">Furnisher / creditor</option>
          </select>
        </label>
        <label>
          Account / creditor
          <input
            value={accountName}
            onChange={(e) => setAccountName(e.target.value)}
            style={{ width: '100%' }}
          />
        </label>
        <label>
          Masked account #
          <input value={masked} onChange={(e) => setMasked(e.target.value)} />
        </label>
        <label>
          Field disputed
          <input value={disputedField} onChange={(e) => setDisputedField(e.target.value)} />
        </label>
        <label>
          Reported value
          <input
            value={reportedValue}
            onChange={(e) => setReportedValue(e.target.value)}
            style={{ width: '100%' }}
          />
        </label>
        <label>
          Correct value (optional)
          <input
            value={claimed}
            onChange={(e) => setClaimed(e.target.value)}
            style={{ width: '100%' }}
          />
        </label>
        <label>
          Factual explanation
          <textarea
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            rows={4}
            style={{ width: '100%' }}
          />
        </label>
        <label>
          Supporting documents (comma-separated)
          <input
            value={evidence}
            onChange={(e) => setEvidence(e.target.value)}
            style={{ width: '100%' }}
          />
        </label>
        <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
          <input
            type="checkbox"
            checked={attestation}
            onChange={(e) => setAttestation(e.target.checked)}
          />
          <span>
            I attest these facts are accurate to the best of my knowledge. I am not claiming
            identity theft unless it occurred.
          </span>
        </label>
        {error ? <p style={{ color: 'var(--danger)' }}>{error}</p> : null}
        <button
          type="button"
          className="btn btn-primary"
          disabled={busy || !attestation}
          onClick={() => void generate()}
        >
          Generate dispute draft
        </button>
      </div>
      <div className="panel">
        <h2>Letter draft</h2>
        {!draft ? (
          <p className="muted">Complete the checklist and generate a draft to review.</p>
        ) : (
          <>
            <p>
              <strong>{draft.subject}</strong>
            </p>
            <pre
              style={{
                whiteSpace: 'pre-wrap',
                fontSize: '0.85rem',
                maxHeight: '22rem',
                overflow: 'auto',
              }}
            >
              {draft.body}
            </pre>
            <h3>Evidence checklist</h3>
            <ul>
              {draft.evidenceChecklist.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="muted" style={{ fontSize: '0.8rem' }}>
              {draft.disclaimer}
            </p>
            <p className="muted" style={{ fontSize: '0.8rem' }}>
              {draft.citationNote}
            </p>
            <button
              type="button"
              className="btn"
              onClick={() => navigator.clipboard.writeText(draft.body)}
            >
              Copy letter
            </button>
          </>
        )}
      </div>
    </div>
  );
}
