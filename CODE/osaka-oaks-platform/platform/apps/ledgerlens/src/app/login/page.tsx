/**
 * Login Page
 * Sign in with Okta OIDC
 */

'use client';

import { signIn } from 'next-auth/react';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[70vh] items-center justify-center">
          <div className="panel w-full max-w-md p-8 text-center">Loading…</div>
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}

function LoginForm() {
  const [loading, setLoading] = useState(false);
  const searchParams = useSearchParams();
  const error = searchParams.get('error');
  const callbackUrl = searchParams.get('callbackUrl') || '/workspace';

  async function handleOktaLogin() {
    setLoading(true);
    try {
      await signIn('okta', {
        callbackUrl,
      });
    } catch (err) {
      console.error('Login error:', err);
      alert('Login failed. Please try again.');
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4">
      <div className="panel w-full max-w-md p-8">
        <div className="mb-8 text-center">
          <h1 className="mb-2 text-3xl font-bold text-foreground">LedgerLens</h1>
          <p className="text-sm text-muted-foreground">Financial clarity for your life</p>
        </div>

        {error ? (
          <div
            className="mb-6 rounded-md border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive"
            role="alert"
          >
            <strong>Authentication Error</strong>
            <br />
            {error === 'OAuthSignin' && 'Error starting OAuth sign-in flow'}
            {error === 'OAuthCallback' && 'Error during OAuth callback'}
            {error === 'OAuthCreateAccount' && 'Could not create account'}
            {error === 'Callback' && 'Error in callback handler'}
            {error === 'Default' && 'An unexpected error occurred'}
            {!['OAuthSignin', 'OAuthCallback', 'OAuthCreateAccount', 'Callback', 'Default'].includes(
              error
            ) && error}
          </div>
        ) : null}

        <button
          type="button"
          onClick={handleOktaLogin}
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-md bg-primary px-6 py-3 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? 'Redirecting to Okta…' : 'Sign in with Okta'}
        </button>

        <div className="mt-6 rounded-md border border-border bg-muted/40 p-4 text-sm text-muted-foreground">
          <p className="m-0 leading-relaxed">
            You&apos;ll be securely redirected to Okta to sign in. After authentication,
            you&apos;ll be brought back to LedgerLens.
          </p>
        </div>

        <p className="mt-8 text-center text-sm text-muted-foreground">
          New to LedgerLens? Your account will be created automatically upon first sign-in.
        </p>
      </div>
    </div>
  );
}
