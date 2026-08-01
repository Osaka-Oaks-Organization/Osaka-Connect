'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { usePlaidLink, type PlaidLinkOnSuccess } from 'react-plaid-link';
import { LINK_TOKEN_KEY, readStoredLinkToken } from '@/components/plaid-link-button';

/**
 * OAuth landing — re-opens Link with the same link_token from localStorage.
 * Must match PLAID_REDIRECT_URI and Plaid Allowed redirect URIs.
 */
export default function PlaidOAuthPage() {
  const router = useRouter();
  const [token, setToken] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setToken(readStoredLinkToken());
    setHydrated(true);
  }, []);

  const onSuccess = useCallback<PlaidLinkOnSuccess>(
    async (public_token, metadata) => {
      if (!public_token) return;
      const res = await fetch('/api/plaid/exchange', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          public_token,
          institution: metadata.institution
            ? {
                institution_id: metadata.institution.institution_id,
                name: metadata.institution.name,
              }
            : undefined,
          accounts: metadata.accounts,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        alert(data.error ?? 'Exchange failed');
        return;
      }
      localStorage.removeItem(LINK_TOKEN_KEY);
      router.replace('/workspace/plaid?linked=1');
    },
    [router],
  );

  const { open, ready } = usePlaidLink({
    token,
    onSuccess,
  });

  useEffect(() => {
    if (hydrated && token && ready) open();
  }, [hydrated, token, ready, open]);

  if (!hydrated) {
    return (
      <main className="shell" style={{ padding: '2rem' }}>
        <p>Resuming bank link…</p>
      </main>
    );
  }

  if (!token) {
    return (
      <main className="shell" style={{ padding: '2rem' }}>
        <h1>Bank link interrupted</h1>
        <p className="muted">
          No saved Link token. Start again from the workspace.
        </p>
        <a className="btn btn-primary" href="/workspace/plaid">
          Back to Plaid
        </a>
      </main>
    );
  }

  return (
    <main className="shell" style={{ padding: '2rem' }}>
      <h1>Completing bank connection</h1>
      <p className="muted">
        {ready ? 'Opening Link…' : 'Loading Link…'} Keep this tab open.
      </p>
    </main>
  );
}
