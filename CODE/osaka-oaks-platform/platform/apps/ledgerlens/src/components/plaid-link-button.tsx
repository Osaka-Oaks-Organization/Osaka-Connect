'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  usePlaidLink,
  type PlaidLinkOnSuccess,
  type PlaidLinkOnExit,
  type PlaidLinkOptions,
} from 'react-plaid-link';

const LINK_TOKEN_KEY = 'ledgerlens.plaid.link_token';

type Props = {
  /** When set, opens Link in update mode for ITEM_LOGIN_REQUIRED. */
  updateItemId?: string;
  label?: string;
  className?: string;
  onLinked?: (itemId: string) => void;
  /** If true, auto-open when token ready (OAuth return). */
  autoOpen?: boolean;
};

async function fetchLinkToken(updateItemId?: string): Promise<string> {
  const res = await fetch('/api/plaid/link-token', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(updateItemId ? { updateItemId } : {}),
  });
  const data = (await res.json()) as { link_token?: string; error?: string };
  if (!res.ok || !data.link_token) {
    throw new Error(data.error ?? 'Failed to create link token');
  }
  return data.link_token;
}

function PlaidLinkInner({
  token,
  onLinked,
  label,
  className,
  autoOpen,
}: {
  token: string;
  onLinked?: (itemId: string) => void;
  label: string;
  className?: string;
  autoOpen?: boolean;
}) {
  const onSuccess = useCallback<PlaidLinkOnSuccess>(
    async (public_token, metadata) => {
      if (!public_token) return;
      try {
        const res = await fetch('/api/plaid/exchange', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            public_token,
            institution_id: metadata.institution?.institution_id ?? null,
            institution_name: metadata.institution?.name ?? null,
            institution: metadata.institution
              ? {
                  institution_id: metadata.institution.institution_id,
                  name: metadata.institution.name,
                }
              : undefined,
          }),
        });
        const data = (await res.json()) as {
          ok?: boolean;
          item_id?: string;
          item?: { item_id: string };
          error?: string;
        };
        if (!res.ok) throw new Error(data.error ?? 'Exchange failed');
        sessionStorage.removeItem(LINK_TOKEN_KEY);
        onLinked?.(data.item_id ?? data.item?.item_id ?? '');
      } catch (err) {
        console.error('[plaid exchange]', err);
        alert(err instanceof Error ? err.message : 'Failed to link bank');
      }
    },
    [onLinked],
  );

  const onExit = useCallback<PlaidLinkOnExit>((err) => {
    if (err) console.warn('[plaid exit]', err);
  }, []);

  const config: PlaidLinkOptions = {
    token,
    onSuccess,
    onExit,
  };

  const { open, ready } = usePlaidLink(config);

  useEffect(() => {
    if (autoOpen && ready) open();
  }, [autoOpen, ready, open]);

  return (
    <button
      type="button"
      className={className ?? 'btn btn-primary'}
      disabled={!ready}
      onClick={() => open()}
    >
      {ready ? label : 'Loading Link…'}
    </button>
  );
}

export function PlaidLinkButton({
  updateItemId,
  label = 'Connect bank (Plaid)',
  className,
  onLinked,
  autoOpen,
}: Props) {
  const [token, setToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const t = await fetchLinkToken(updateItemId);
      sessionStorage.setItem(LINK_TOKEN_KEY, t);
      setToken(t);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Link token error');
    }
  }, [updateItemId]);

  useEffect(() => {
    void load();
  }, [load]);

  if (error) {
    return (
      <div>
        <p style={{ color: 'var(--danger)' }}>{error}</p>
        <button type="button" className="btn btn-ghost" onClick={() => void load()}>
          Retry
        </button>
      </div>
    );
  }

  if (!token) {
    return (
      <button type="button" className={className ?? 'btn btn-primary'} disabled>
        Preparing Link…
      </button>
    );
  }

  return (
    <PlaidLinkInner
      token={token}
      onLinked={onLinked}
      label={label}
      className={className}
      autoOpen={autoOpen}
    />
  );
}

export function readStoredLinkToken(): string | null {
  if (typeof window === 'undefined') return null;
  return sessionStorage.getItem(LINK_TOKEN_KEY);
}

export { LINK_TOKEN_KEY };
