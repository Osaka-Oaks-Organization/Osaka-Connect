'use client';

import { useState } from 'react';
import type { ProfileResponse } from '@platform/profile-client';

type Props = {
  personId: string;
  initial: {
    display_name: string;
    given_name: string;
    family_name: string;
    locale: string;
    timezone: string;
  };
  remote: ProfileResponse | null;
};

export function ProfileEditor({ personId, initial, remote }: Props) {
  const [displayName, setDisplayName] = useState(initial.display_name);
  const [givenName, setGivenName] = useState(initial.given_name);
  const [familyName, setFamilyName] = useState(initial.family_name);
  const [timezone, setTimezone] = useState(initial.timezone || 'America/Chicago');
  const [locale, setLocale] = useState(initial.locale || 'en');
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus('saving');
    setError(null);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          display_name: displayName || null,
          given_name: givenName || null,
          family_name: familyName || null,
          locale: locale === 'ja' ? 'ja' : 'en',
          timezone: timezone || null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Save failed');
      }
      setStatus('saved');
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : 'Save failed');
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="mt-8 space-y-4 rounded-lg border border-outline-variant bg-surface p-6"
    >
      <h2 className="text-xl font-bold">Edit shared profile</h2>
      <p className="text-sm text-on-surface-variant">
        Saved on Profile Service and keyed by <code className="font-mono">{personId}</code>.
        {remote
          ? ' Linked identity is stored as (idp, external_sub), not the Okta client secret.'
          : ' Profile Service was unreachable — login still works from the session JWT.'}
      </p>
      <label className="block text-sm font-medium">
        Display name
        <input
          className="mt-1 w-full rounded-lg border border-outline-variant bg-background px-3 py-2"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
        />
      </label>
      <div className="grid gap-4 md:grid-cols-2">
        <label className="block text-sm font-medium">
          Given name
          <input
            className="mt-1 w-full rounded-lg border border-outline-variant bg-background px-3 py-2"
            value={givenName}
            onChange={(e) => setGivenName(e.target.value)}
          />
        </label>
        <label className="block text-sm font-medium">
          Family name
          <input
            className="mt-1 w-full rounded-lg border border-outline-variant bg-background px-3 py-2"
            value={familyName}
            onChange={(e) => setFamilyName(e.target.value)}
          />
        </label>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <label className="block text-sm font-medium">
          Locale
          <select
            className="mt-1 w-full rounded-lg border border-outline-variant bg-background px-3 py-2"
            value={locale}
            onChange={(e) => setLocale(e.target.value)}
          >
            <option value="en">en</option>
            <option value="ja">ja</option>
          </select>
        </label>
        <label className="block text-sm font-medium">
          Timezone
          <input
            className="mt-1 w-full rounded-lg border border-outline-variant bg-background px-3 py-2"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            placeholder="America/Chicago"
          />
        </label>
      </div>
      <button
        type="submit"
        disabled={status === 'saving' || !remote}
        className="rounded-lg bg-primary px-4 py-2 font-medium text-on-primary disabled:opacity-50"
      >
        {status === 'saving' ? 'Saving…' : 'Save profile'}
      </button>
      {status === 'saved' ? <p className="text-sm text-teal-700">Saved.</p> : null}
      {error ? <p className="text-sm text-red-700">{error}</p> : null}
    </form>
  );
}
