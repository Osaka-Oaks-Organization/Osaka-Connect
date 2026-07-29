'use client';

import { useEffect, useState } from 'react';
import { WorkspaceShell } from '@/components/ledger-ui';
import { formatUsd } from '@/domain/finance';
import type { CreditEstimate, PaydownScenario } from '@platform/credit-score';

export default function CreditWorkspacePage() {
  const [estimate, setEstimate] = useState<CreditEstimate | null>(null);
  const [simulation, setSimulation] = useState<PaydownScenario | null>(null);
  const [paydown, setPaydown] = useState(500);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function load(paydownUsd?: number) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/credit/estimate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ useDemo: true, paydownUsd }),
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
    void load();
  }, []);

  return (
    <WorkspaceShell title="Credit — directional estimate">
      <div className="docs-grid">
        <div className="panel docs-panel">
          <h2>Liabilities proxy</h2>
          <p className="muted">
            Uses public FICO 8-style factor weights on balances/limits (demo
            accounts until Plaid <code>/liabilities/get</code> is linked).{' '}
            <strong>Not a bureau score.</strong> Real FICO needs Array (or
            similar) + FCRA permissible purpose.
          </p>
          {busy ? <p>Estimating…</p> : null}
          {error ? <p style={{ color: 'var(--danger)' }}>{error}</p> : null}
          {estimate ? (
            <>
              <p style={{ fontSize: '2.5rem', margin: '0.5rem 0' }}>
                <strong>{estimate.score}</strong>
                <span className="muted" style={{ fontSize: '1rem' }}>
                  {' '}
                  / 850 · {estimate.band.replace('_', ' ')}
                </span>
              </p>
              <p className="muted">
                Utilization {(estimate.utilization * 100).toFixed(0)}% ·{' '}
                {formatUsd(estimate.totalBalance)} /{' '}
                {formatUsd(estimate.totalLimit)} revolving
              </p>
              <ul>
                {estimate.factors.map((f) => (
                  <li key={f.id}>
                    <strong>{f.id.replace('_', ' ')}</strong> (
                    {(f.weight * 100).toFixed(0)}%) — {f.score.toFixed(0)}/100
                    <div className="muted">{f.detail}</div>
                  </li>
                ))}
              </ul>
              <p className="muted" style={{ fontSize: '0.85rem' }}>
                {estimate.disclaimer}
              </p>
            </>
          ) : null}
        </div>
        <div className="panel">
          <h2>Pay-down simulator</h2>
          <label className="muted" htmlFor="paydown">
            Apply $ to revolving balances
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
            <button
              type="button"
              className="btn btn-primary"
              disabled={busy}
              onClick={() => void load(paydown)}
            >
              Simulate
            </button>
          </div>
          {simulation ? (
            <div style={{ marginTop: '1rem' }}>
              <p>
                Score {simulation.before.score} →{' '}
                <strong>{simulation.after.score}</strong>{' '}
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
          ) : (
            <p className="muted">Run a simulation to compare.</p>
          )}
          <h3 style={{ marginTop: '1.5rem' }}>Integration path</h3>
          <ol className="muted">
            <li>Now: this proxy + demo (or Plaid liabilities)</li>
            <li>Gate pulls with @platform/fcra-rules (purpose + consent)</li>
            <li>Swap CreditPort → Array for real FICO (consumer lane)</li>
          </ol>
          <p className="muted" style={{ marginTop: '1rem', fontSize: '0.85rem' }}>
            See <code>CREDIT.md</code> · try{' '}
            <code>POST /api/credit/fcra</code> for the medical-debt vacatur
            bitemporal demo.
          </p>
        </div>
      </div>
    </WorkspaceShell>
  );
}
