'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { WorkspaceShell } from '@/components/ledger-ui';
import { PlaidLinkButton } from '@/components/plaid-link-button';

type PlaidItem = {
  item_id: string;
  institution_id: string | null;
  institution_name: string | null;
  status: string;
  error_code: string | null;
  error_message: string | null;
  cursor: string | null;
  products: string[];
};

type AccountRow = {
  account_id: string;
  name: string;
  mask: string | null;
  type: string;
  subtype: string | null;
  balances: {
    current: number | null;
    available: number | null;
    iso_currency_code: string | null;
  };
};

type PlaidReadiness = {
  ready: boolean;
  readyForLink?: boolean;
  readyForWebhooks?: boolean;
  environment: string;
  configured: Record<string, boolean>;
  products: string[];
  optionalProducts: string[];
  dashboardChecks: string[];
};

export default function PlaidWorkspacePage() {
  const { status } = useSession();
  const [items, setItems] = useState<PlaidItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [accounts, setAccounts] = useState<Record<string, AccountRow[]>>({});
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [readiness, setReadiness] = useState<PlaidReadiness | null>(null);

  const refresh = useCallback(async () => {
    if (status !== 'authenticated') return;
    setError(null);
    try {
      const res = await fetch('/api/plaid/items', { cache: 'no-store' });
      const data = (await res.json()) as { items?: PlaidItem[]; error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Failed to load items');
      setItems(data.items ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load');
    }
  }, [status]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (status !== 'authenticated') return;
    void fetch('/api/plaid/status', { cache: 'no-store' })
      .then(async (res) => {
        if (res.ok) setReadiness((await res.json()) as PlaidReadiness);
      })
      .catch(() => undefined);
  }, [status]);

  async function sandboxSmoke() {
    setBusy(true);
    setError(null);
    setSyncMsg(null);
    try {
      const res = await fetch('/api/plaid/sandbox/public-token', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({}),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        item_id?: string;
        accounts?: number;
        balances?: number;
        error?: string;
        error_code?: string;
      };
      if (!res.ok) {
        throw new Error(
          [data.error_code, data.error].filter(Boolean).join(': ') || 'Sandbox smoke failed',
        );
      }
      setSyncMsg(
        `Sandbox Item ${data.item_id} stored · ${data.accounts} accounts · decrypt OK (${data.balances} balances)`,
      );
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sandbox smoke failed');
    } finally {
      setBusy(false);
    }
  }

  async function loadAccounts(itemId: string) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/plaid/accounts?item_id=${encodeURIComponent(itemId)}`);
      const data = (await res.json()) as {
        accounts?: AccountRow[];
        error?: string;
        error_code?: string;
      };
      if (!res.ok) throw new Error(data.error ?? 'Balance fetch failed');
      setAccounts((prev) => ({ ...prev, [itemId]: data.accounts ?? [] }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Balance fetch failed');
      void refresh();
    } finally {
      setBusy(false);
    }
  }

  async function syncTransactions(itemId: string) {
    setBusy(true);
    setSyncMsg(null);
    setError(null);
    try {
      const res = await fetch('/api/plaid/transactions/sync', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ item_id: itemId }),
      });
      const data = (await res.json()) as {
        counts?: { added: number; modified: number; removed: number };
        error?: string;
      };
      if (!res.ok) throw new Error(data.error ?? 'Sync failed');
      setSyncMsg(
        `Synced ${data.counts?.added ?? 0} added · ${data.counts?.modified ?? 0} modified · ${data.counts?.removed ?? 0} removed`,
      );
      void refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sync failed');
    } finally {
      setBusy(false);
    }
  }

  async function syncLiabilitiesToCalendar(itemId: string) {
    setBusy(true);
    setSyncMsg(null);
    setError(null);
    try {
      const res = await fetch('/api/plaid/liabilities/sync', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ item_id: itemId }),
      });
      const data = (await res.json()) as {
        upserted?: number;
        found?: number;
        error?: string;
        error_code?: string;
        hint?: string;
      };
      if (!res.ok) {
        throw new Error(
          [data.error_code, data.error, data.hint].filter(Boolean).join(' — ') ||
            'Liabilities sync failed',
        );
      }
      setSyncMsg(
        `Calendar: ${data.upserted ?? 0} liability due date(s) from ${data.found ?? 0} account(s). Open /calendar to review.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Liabilities sync failed');
    } finally {
      setBusy(false);
    }
  }

  async function unlink(itemId: string) {
    if (!confirm('Disconnect this bank from LedgerLens?')) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/plaid/items/${encodeURIComponent(itemId)}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const data = (await res.json()) as { error?: string };
        throw new Error(data.error ?? 'Unlink failed');
      }
      setAccounts((prev) => {
        const next = { ...prev };
        delete next[itemId];
        return next;
      });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unlink failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <WorkspaceShell title="Plaid — bank link (Sandbox)">
      <div className="panel" style={{ marginBottom: '1rem' }}>
        {readiness ? (
          <details
            open={!readiness.readyForLink}
            style={{ marginBottom: '0.75rem' }}
          >
            <summary style={{ cursor: 'pointer', fontWeight: 700 }}>
              Plaid {readiness.environment} setup:{' '}
              {readiness.readyForLink
                ? readiness.readyForWebhooks
                  ? 'ready (Link + webhooks)'
                  : 'Link ready · webhook optional for auto-sync'
                : 'action required'}
            </summary>
            <p className="muted">
              Required: {readiness.products.join(', ') || 'none'} · Optional:{' '}
              {readiness.optionalProducts.join(', ') || 'none'}
            </p>
            {!readiness.readyForLink ? (
              <ul>
                {Object.entries(readiness.configured)
                  .filter(([name, present]) => !present && name !== 'webhookUrl')
                  .map(([name]) => (
                    <li key={name}>Missing server setting: {name}</li>
                  ))}
              </ul>
            ) : null}
            {!readiness.configured.webhookUrl ? (
              <p className="muted">
                Webhook URL empty or localhost — Link still works; use manual
                Sync, or set a public HTTPS URL (ngrok / Vercel) for auto updates.
              </p>
            ) : null}
            <ol>
              {readiness.dashboardChecks.map((check) => (
                <li key={check}>{check}</li>
              ))}
            </ol>
          </details>
        ) : null}
        <p className="muted">
          Sandbox test login: <code>user_good</code> / <code>pass_good</code>. Access
          tokens stay encrypted on the server and are never shown in the browser.
          Configure redirect URI <code>/plaid/oauth</code> and a webhook URL in the
          Plaid dashboard before OAuth banks or webhook delivery will work.
        </p>
        {status !== 'authenticated' ? (
          <p>
            <a href="/login">Sign in</a> to link a bank account.
          </p>
        ) : (
          <div className="cta-row" style={{ gap: '0.5rem', flexWrap: 'wrap' }}>
            <PlaidLinkButton onLinked={() => void refresh()} />
            <button
              type="button"
              className="btn btn-ghost"
              disabled={busy}
              onClick={() => void sandboxSmoke()}
              title="Creates Item via /sandbox/public_token/create — no Link UI"
            >
              Sandbox smoke (no UI)
            </button>
          </div>
        )}
        {error ? (
          <p style={{ color: 'var(--danger)', marginTop: '0.75rem' }}>{error}</p>
        ) : null}
        {syncMsg ? <p className="muted" style={{ marginTop: '0.75rem' }}>{syncMsg}</p> : null}
      </div>

      <div className="panel">
        <h2>Linked items</h2>
        {items.length === 0 ? (
          <p className="muted">No banks linked yet.</p>
        ) : (
          <ul className="amount-list" style={{ listStyle: 'none', padding: 0 }}>
            {items.map((item) => (
              <li
                key={item.item_id}
                style={{
                  borderBottom: '1px solid var(--fog)',
                  padding: '0.75rem 0',
                }}
              >
                <strong>{item.institution_name ?? 'Institution'}</strong>
                <span className="muted">
                  {' '}
                  · {item.status}
                  {item.error_code ? ` · ${item.error_code}` : ''}
                </span>
                <div className="muted" style={{ fontSize: '0.8rem' }}>
                  item_id: {item.item_id}
                </div>
                <div className="cta-row" style={{ marginTop: '0.5rem', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    disabled={busy}
                    onClick={() => void loadAccounts(item.item_id)}
                  >
                    Balances
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    disabled={busy}
                    onClick={() => void syncTransactions(item.item_id)}
                  >
                    Sync transactions
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost"
                    disabled={busy}
                    onClick={() => void syncLiabilitiesToCalendar(item.item_id)}
                    title="Requires Liabilities enabled under Settings → Team → Products"
                  >
                    Sync dues → calendar
                  </button>
                  <a className="btn btn-ghost" href="/calendar">
                    Open calendar
                  </a>
                  {item.status === 'login_required' ? (
                    <PlaidLinkButton
                      updateItemId={item.item_id}
                      label="Re-authenticate"
                      className="btn btn-primary"
                      onLinked={() => void refresh()}
                    />
                  ) : null}
                  <button
                    type="button"
                    className="btn btn-ghost"
                    style={{ color: 'var(--danger)' }}
                    disabled={busy}
                    onClick={() => void unlink(item.item_id)}
                  >
                    Disconnect
                  </button>
                </div>
                {accounts[item.item_id]?.length ? (
                  <table className="actuarial-table" style={{ marginTop: '0.75rem', width: '100%' }}>
                    <thead>
                      <tr>
                        <th>Account</th>
                        <th>Type</th>
                        <th>Current</th>
                        <th>Available</th>
                      </tr>
                    </thead>
                    <tbody>
                      {accounts[item.item_id].map((a) => (
                        <tr key={a.account_id}>
                          <td>
                            {a.name}
                            {a.mask ? ` ···${a.mask}` : ''}
                          </td>
                          <td>
                            {a.type}
                            {a.subtype ? ` / ${a.subtype}` : ''}
                          </td>
                          <td>{a.balances.current ?? '—'}</td>
                          <td>{a.balances.available ?? '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </WorkspaceShell>
  );
}
