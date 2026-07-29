'use client';

import { initializeLiff, getLiffProfile, getAccessToken } from '@/lib/liff';
import { useLocale } from '@/components/LocaleProvider';

interface LineLoginButtonProps {
  onSuccess?: (personId: string) => void;
}

/** LIFF login → BFF /api/auth/line → Profile Service person_id */
export function LineLoginButton({ onSuccess }: LineLoginButtonProps) {
  const { tr } = useLocale();

  const handleLogin = async () => {
    const ok = await initializeLiff();
    if (!ok) return;

    const profile = await getLiffProfile();
    const accessToken = await getAccessToken();
    if (!accessToken) {
      console.error('No LINE access token');
      return;
    }

    const res = await fetch('/api/auth/line', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ accessToken, profile }),
    });
    const data = (await res.json()) as { ok?: boolean; person_id?: string };
    if (data.ok && data.person_id) {
      onSuccess?.(data.person_id);
      window.location.href = '/?line=ok';
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleLogin()}
      className="btn"
      style={{ background: '#06C755', color: '#fff' }}
    >
      {tr('lineLogin')}
    </button>
  );
}
