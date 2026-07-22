'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function OktaAuthCallbackPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const personId = params.get('person_id');
    const errorParam = params.get('error');

    if (errorParam) {
      setError('Authentication failed. Please try again.');
      setLoading(false);
      return;
    }

    if (!personId || personId === 'pending') {
      setError(
        'Sign-in is not fully wired yet. Okta callback stub received — configure Profile resolve next.',
      );
      setLoading(false);
      return;
    }

    sessionStorage.setItem('person_id', personId);
    setLoading(false);
    router.replace('/dashboard');
  }, [router]);

  return (
    <div className="page" style={{ maxWidth: 420, margin: '4rem auto' }}>
      <h1>Signing in</h1>
      {error ? (
        <>
          <p className="muted">{error}</p>
          <Link className="btn btn-primary" href="/">
            Back home
          </Link>
        </>
      ) : (
        <p className="muted">{loading ? 'Loading profile…' : 'Redirecting…'}</p>
      )}
    </div>
  );
}
