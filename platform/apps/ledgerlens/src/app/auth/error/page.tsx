'use client';

import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';

function AuthErrorPageContent() {
  const searchParams = useSearchParams();
  const error = searchParams?.get('error');
  const [origin, setOrigin] = useState('');

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const errorMessages: Record<string, { title: string; message: string }> = {
    Configuration: {
      title: 'Configuration Error',
      message:
        'Okta sign-in reached LedgerLens, but the token exchange failed. Locally this is usually DNS (VPN/MagicDNS cannot resolve login.osakaoaks.org from Node). Demo login still works without Okta.',
    },
    AccessDenied: {
      title: 'Access Denied',
      message: 'You do not have permission to sign in.',
    },
    Verification: {
      title: 'Verification Error',
      message: 'The verification token has expired or has already been used.',
    },
    OAuthSignin: {
      title: 'OAuth Sign-in Error',
      message: 'Error starting OAuth sign-in flow. Please try again.',
    },
    OAuthCallback: {
      title: 'OAuth Callback Error',
      message: 'Error during OAuth callback. Please try again.',
    },
    OAuthCreateAccount: {
      title: 'Account Creation Error',
      message: 'Could not create OAuth account. Please try again.',
    },
    EmailCreateAccount: {
      title: 'Account Creation Error',
      message: 'Could not create email account. Please try again.',
    },
    Callback: {
      title: 'Callback Error',
      message: 'Error in callback handler. Please try again.',
    },
    Default: {
      title: 'Authentication Error',
      message: 'An unexpected error occurred during authentication.',
    },
  };

  const errorInfo = errorMessages[error || 'Default'] || errorMessages.Default;

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'var(--bg, #f5f5f5)',
      }}
    >
      <div
        className="panel"
        style={{
          maxWidth: '500px',
          width: '100%',
          margin: '2rem',
          padding: '2rem',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <div
            style={{
              fontSize: '3rem',
              marginBottom: '1rem',
            }}
          >
            ⚠️
          </div>
          <h1
            style={{
              fontSize: '1.75rem',
              fontWeight: 700,
              marginBottom: '0.5rem',
              color: '#d32f2f',
            }}
          >
            {errorInfo.title}
          </h1>
          <p
            style={{
              color: 'var(--dim)',
              fontSize: '1rem',
              lineHeight: '1.6',
            }}
          >
            {errorInfo.message}
          </p>
        </div>

        {error && (
          <div
            style={{
              padding: '1rem',
              marginBottom: '1.5rem',
              background: '#fff3cd',
              border: '1px solid #ffc107',
              borderRadius: '4px',
              fontSize: '0.85rem',
              color: '#856404',
            }}
          >
            <strong>Error Code:</strong> {error}
            {error === 'Configuration' && origin ? (
              <div style={{ margin: '0.75rem 0 0' }}>
                <p style={{ margin: '0 0 0.5rem' }}>
                  Restart <code>pnpm dev</code>, then try Sign in with Okta again from{' '}
                  <code>{origin}/login</code>. Demo login still works.
                </p>
                <p style={{ margin: 0 }}>
                  Callback URI:
                  <br />
                  <code>
                    {origin}/api/auth/callback/okta
                  </code>
                </p>
              </div>
            ) : null}
          </div>
        )}

        <div style={{ display: 'flex', gap: '1rem', flexDirection: 'column' }}>
          <Link
            href="/login"
            style={{
              display: 'block',
              width: '100%',
              padding: '0.875rem 1.5rem',
              fontSize: '1rem',
              fontWeight: 600,
              background: '#0066cc',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              textAlign: 'center',
              textDecoration: 'none',
              transition: 'background 0.2s',
            }}
          >
            Try Again
          </Link>

          <Link
            href="/"
            style={{
              display: 'block',
              width: '100%',
              padding: '0.875rem 1.5rem',
              fontSize: '1rem',
              fontWeight: 600,
              background: 'transparent',
              color: '#0066cc',
              border: '2px solid #0066cc',
              borderRadius: '6px',
              textAlign: 'center',
              textDecoration: 'none',
              transition: 'all 0.2s',
            }}
          >
            Go Home
          </Link>
        </div>

        <div
          style={{
            marginTop: '2rem',
            textAlign: 'center',
            fontSize: '0.85rem',
            color: 'var(--dim)',
          }}
        >
          <p style={{ margin: 0 }}>
            If this problem persists, please contact support with the error code
            above.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function AuthErrorPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh' }} />}>
      <AuthErrorPageContent />
    </Suspense>
  );
}
