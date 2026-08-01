'use client';

import { useMemo, useState } from 'react';
import { WorkspaceShell } from '@/components/ledger-ui';
import { useDebtStore } from '@/components/debt-store';
import {
  buildAmortizationSchedule,
  draftDebtFromOcr,
  simulatePayoffStrategy,
  type DebtAccount,
  type PayoffStrategy,
} from '@/domain/debt';
import { formatUsd } from '@/domain/finance';
import { formatRatePct } from '@/domain/pdf-amounts';

export default function DebtPayoffPage() {
  const { debts, upsertDebt, removeDebt, clearDebts } = useDebtStore();
  const [strategy, setStrategy] = useState<PayoffStrategy>('avalanche');
  const [extra, setExtra] = useState(100);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: '',
    balance: '',
    aprAnnual: '',
    minPayment: '',
  });

  const selected =
    debts.find((d) => d.id === selectedId) ?? debts[0] ?? null;

  const payoff = useMemo(
    () => simulatePayoffStrategy(debts, Number(extra) || 0, strategy),
    [debts, extra, strategy],
  );

  const schedule = useMemo(() => {
    if (!selected) return [];
    const payment = Math.max(selected.minPayment, Number(extra) || 0);
    return buildAmortizationSchedule(
      selected.balance,
      selected.aprAnnual,
      payment,
      120,
    );
  }, [selected, extra]);

  function addManualDebt() {
    const balance = Number(form.balance);
    const aprAnnual = Number(form.aprAnnual);
    const minPayment = Number(form.minPayment);
    if (!Number.isFinite(balance) || balance <= 0) return;
    if (!Number.isFinite(aprAnnual) || aprAnnual < 0) return;
    const debt = draftDebtFromOcr({
      name: form.name || 'Debt account',
      balance,
      aprAnnual,
      minPayment: Number.isFinite(minPayment) && minPayment > 0 ? minPayment : undefined,
    });
    upsertDebt(debt);
    setSelectedId(debt.id);
    setForm({ name: '', balance: '', aprAnnual: '', minPayment: '' });
  }

  function updateDebt(id: string, patch: Partial<DebtAccount>) {
    const current = debts.find((d) => d.id === id);
    if (!current) return;
    upsertDebt({ ...current, ...patch });
  }

  return (
    <WorkspaceShell title="Debt — actuarial table & payoff forecast">
      <div className="split-2">
        <div className="panel">
          <h2>Debt accounts</h2>
          <p className="muted">
            Avalanche pays highest interest % first. Snowball pays lowest balance
            first. Amounts use $xx.yy; rates use x.xx%.
          </p>

          <div className="add-form debt-form">
            <input
              placeholder="Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <input
              placeholder="Balance $xx.yy"
              value={form.balance}
              onChange={(e) => setForm({ ...form, balance: e.target.value })}
            />
            <input
              placeholder="APR %"
              value={form.aprAnnual}
              onChange={(e) => setForm({ ...form, aprAnnual: e.target.value })}
            />
            <input
              placeholder="Min payment"
              value={form.minPayment}
              onChange={(e) => setForm({ ...form, minPayment: e.target.value })}
            />
            <button type="button" className="btn btn-primary" onClick={addManualDebt}>
              Add debt
            </button>
          </div>

          {debts.length === 0 ? (
            <p className="muted">
              No debts yet. Upload statements on{' '}
              <a href="/workspace/documents">Documents</a> or add manually.
            </p>
          ) : (
            <table className="actuarial-table">
              <thead>
                <tr>
                  <th>Account</th>
                  <th>Balance</th>
                  <th>APR</th>
                  <th>Min pay</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {debts.map((d) => (
                  <tr
                    key={d.id}
                    className={selected?.id === d.id ? 'is-selected' : undefined}
                    onClick={() => setSelectedId(d.id)}
                  >
                    <td>
                      <input
                        value={d.name}
                        onChange={(e) => updateDebt(d.id, { name: e.target.value })}
                      />
                      {d.sourceDoc ? (
                        <div className="muted" style={{ fontSize: '0.8em' }}>
                          {d.sourceDoc}
                        </div>
                      ) : null}
                    </td>
                    <td>
                      <input
                        value={d.balance}
                        onChange={(e) =>
                          updateDebt(d.id, {
                            balance: Number(e.target.value) || 0,
                          })
                        }
                      />
                    </td>
                    <td>
                      <input
                        value={d.aprAnnual}
                        onChange={(e) =>
                          updateDebt(d.id, {
                            aprAnnual: Number(e.target.value) || 0,
                          })
                        }
                      />
                    </td>
                    <td>
                      <input
                        value={d.minPayment}
                        onChange={(e) =>
                          updateDebt(d.id, {
                            minPayment: Number(e.target.value) || 0,
                          })
                        }
                      />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeDebt(d.id);
                        }}
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {debts.length > 0 ? (
            <button
              type="button"
              className="btn btn-ghost"
              style={{ marginTop: '0.75rem', color: 'var(--danger)' }}
              onClick={clearDebts}
            >
              Clear all debts
            </button>
          ) : null}
        </div>

        <div className="panel">
          <h2>Payoff forecast</h2>
          <label className="muted" htmlFor="strategy">
            Strategy
          </label>
          <select
            id="strategy"
            value={strategy}
            onChange={(e) => setStrategy(e.target.value as PayoffStrategy)}
          >
            <option value="avalanche">Avalanche (highest interest % first)</option>
            <option value="snowball">Snowball (lowest balance first)</option>
          </select>
          <label className="muted" htmlFor="extra">
            Extra monthly payment
          </label>
          <input
            id="extra"
            type="number"
            min={0}
            step="0.01"
            value={extra}
            onChange={(e) => setExtra(Number(e.target.value))}
          />
          <div className="payoff-summary">
            <p>
              <strong>Months to debt-free:</strong> {payoff.months || '—'}
            </p>
            <p>
              <strong>Total interest:</strong> {formatUsd(payoff.totalInterest)}
            </p>
            <p>
              <strong>Total paid:</strong> {formatUsd(payoff.totalPaid)}
            </p>
            <p className="muted">
              Focus order:{' '}
              {payoff.order
                .map((id) => debts.find((d) => d.id === id)?.name ?? id)
                .join(' → ') || '—'}
            </p>
          </div>

          <h3>Monthly payoff path</h3>
          <div className="table-scroll">
            <table className="actuarial-table">
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Interest</th>
                  <th>Principal</th>
                  <th>Remaining</th>
                  <th>Focus</th>
                </tr>
              </thead>
              <tbody>
                {payoff.schedule.slice(0, 60).map((row) => (
                  <tr key={row.month}>
                    <td>{row.month}</td>
                    <td>{formatUsd(row.interestPaid)}</td>
                    <td>{formatUsd(row.principalPaid)}</td>
                    <td>{formatUsd(row.remaining)}</td>
                    <td>
                      {debts.find((d) => d.id === row.focusId)?.name ?? '—'}
                    </td>
                  </tr>
                ))}
                {!payoff.schedule.length ? (
                  <tr>
                    <td colSpan={5} className="muted">
                      Add debts to forecast payoff
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div className="panel" style={{ marginTop: '1.25rem' }}>
        <h2>
          Actuarial amortization
          {selected ? ` — ${selected.name}` : ''}
        </h2>
        {selected ? (
          <>
            <p className="muted">
              Balance {formatUsd(selected.balance)} @{' '}
              {formatRatePct(selected.aprAnnual)} · payment{' '}
              {formatUsd(Math.max(selected.minPayment, Number(extra) || 0))}
            </p>
            <div className="table-scroll">
              <table className="actuarial-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Payment</th>
                    <th>Interest</th>
                    <th>Principal</th>
                    <th>Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {schedule.map((row) => (
                    <tr key={row.period}>
                      <td>{row.period}</td>
                      <td>{formatUsd(row.payment)}</td>
                      <td>{formatUsd(row.interest)}</td>
                      <td>{formatUsd(row.principal)}</td>
                      <td>{formatUsd(row.balance)}</td>
                    </tr>
                  ))}
                  {!schedule.length ? (
                    <tr>
                      <td colSpan={5} className="muted">
                        Increase payment above monthly interest to amortize
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className="muted">Select a debt to view its amortization table.</p>
        )}
      </div>
    </WorkspaceShell>
  );
}
