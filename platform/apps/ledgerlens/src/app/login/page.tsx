/**
 * Login Page
 * Okta OIDC plus optional demo credentials when ENABLE_DEMO_LOGIN=true
 */

'use client';

import { getProviders, signIn } from 'next-auth/react';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';

const publicDemoEnabled = process.env.NEXT_PUBLIC_ENABLE_DEMO_LOGIN === 'true';

function LoginPageContent() {
  const [loading, setLoading] = useState<'okta' | 'demo' | false>(false);
  const [demoEnabled, setDemoEnabled] = useState(publicDemoEnabled);
  const [oktaEnabled, setOktaEnabled] = useState(false);
  const [email, setEmail] = useState('admin@ledgerlens.local');
  const [password, setPassword] = useState('admin123');
  const searchParams = useSearchParams();
  const error = searchParams?.get('error');
  const rawCallback = searchParams?.get('callbackUrl') || '/workspace';
  const callbackUrl =
    rawCallback.startsWith('/') && !rawCallback.startsWith('//') ? rawCallback : '/workspace';
  const isAdminRequired = error === 'AdminAccessRequired';

  useEffect(() => {
    getProviders()
      .then((providers) => {
        setDemoEnabled(Boolean(providers?.credentials) || publicDemoEnabled);
        setOktaEnabled(Boolean(providers?.okta));
      })
      .catch((error) => {
        console.error('Failed to load auth providers:', error);
        setDemoEnabled(publicDemoEnabled);
      });
  }, []);

  async function handleOktaLogin() {
    setLoading('okta');
    try {
      await signIn('okta', { callbackUrl });
    } catch (err) {
      console.error('Login error:', err);
      alert('Login failed. Please try again.');
      setLoading(false);
    }
  }

  async function handleDemoLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading('demo');
    try {
      await signIn('credentials', {
        email,
        password,
        callbackUrl,
      });
    } catch (err) {
      console.error('Demo login error:', err);
      alert('Demo login failed. Please try again.');
      setLoading(false);
    }
  }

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
          maxWidth: '420px',
          width: '100%',
          margin: '2rem',
          padding: '2rem',
        }}
      >
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h1
            style={{
              fontSize: '2rem',
              fontWeight: 700,
              marginBottom: '0.5rem',
            }}
          >
            LedgerLens
          </h1>
          <p
            style={{
              color: 'var(--dim)',
              fontSize: '0.95rem',
            }}
          >
            Financial clarity for your life
          </p>
        </div>

        {isAdminRequired && (
          <div
            style={{
              padding: '1rem',
              marginBottom: '1.5rem',
              background: '#fff3cd',
              border: '1px solid #ffc107',
              borderRadius: '4px',
              color: '#856404',
              fontSize: '0.9rem',
            }}
          >
            <strong>Administrator access required</strong>
            <br />
            Sign in with an admin account, or use the demo admin login below.
          </div>
        )}

        {error && !isAdminRequired && (
          <div
            style={{
              padding: '1rem',
              marginBottom: '1.5rem',
              background: '#fee',
              border: '1px solid #fcc',
              borderRadius: '4px',
              color: '#c00',
              fontSize: '0.9rem',
            }}
          >
            <strong>Authentication Error</strong>
            <br />
            {error === 'OAuthSignin' && 'Error starting OAuth sign-in flow'}
            {error === 'OAuthCallback' && 'Error during OAuth callback'}
            {error === 'OAuthCreateAccount' && 'Could not create account'}
            {error === 'Callback' && 'Error in callback handler'}
            {error === 'CredentialsSignin' && 'Invalid demo email or password'}
            {error === 'Configuration' &&
              'Okta token exchange failed (often local DNS/VPN). Restart pnpm dev and try Sign in with Okta again, or use demo login.'}
            {error === 'Default' && 'An unexpected error occurred'}
            {![
              'OAuthSignin',
              'OAuthCallback',
              'OAuthCreateAccount',
              'Callback',
              'CredentialsSignin',
              'Configuration',
              'Default',
              'AdminAccessRequired',
            ].includes(error) && error}
          </div>
        )}

        {demoEnabled && (
          <form onSubmit={handleDemoLogin} style={{ marginBottom: '1.5rem' }}>
            <p
              style={{
                fontSize: '0.8rem',
                fontWeight: 600,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
                color: 'var(--dim)',
                marginBottom: '0.75rem',
              }}
            >
              Demo login
            </p>
            <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.75rem' }}>
              Email
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                style={{
                  display: 'block',
                  width: '100%',
                  marginTop: '0.35rem',
                  padding: '0.65rem 0.75rem',
                  border: '1px solid var(--fog, #ddd)',
                  borderRadius: '6px',
                  fontSize: '1rem',
                }}
              />
            </label>
            <label style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.75rem' }}>
              Password
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                style={{
                  display: 'block',
                  width: '100%',
                  marginTop: '0.35rem',
                  padding: '0.65rem 0.75rem',
                  border: '1px solid var(--fog, #ddd)',
                  borderRadius: '6px',
                  fontSize: '1rem',
                }}
              />
            </label>
            <button
              type="submit"
              disabled={loading !== false}
              style={{
                width: '100%',
                padding: '0.875rem 1.5rem',
                fontSize: '1rem',
                fontWeight: 600,
                background: loading ? '#ddd' : '#0f766e',
                color: '#fff',
                border: 'none',
                borderRadius: '6px',
                cursor: loading ? 'not-allowed' : 'pointer',
              }}
            >
              {loading === 'demo' ? 'Signing in…' : 'Sign in for demo'}
            </button>
            <p
              style={{
                margin: '0.75rem 0 0',
                fontSize: '0.8rem',
                color: 'var(--dim)',
                lineHeight: 1.5,
              }}
            >
              Admin (all pages): <code>admin@ledgerlens.local</code> / <code>admin123</code>
              <br />
              User: <code>demo@ledgerlens.local</code> / <code>demo123</code>
            </p>
          </form>
        )}

        {oktaEnabled && (
          <button
            type="button"
            onClick={handleOktaLogin}
            disabled={loading !== false}
            style={{
              width: '100%',
              padding: '0.875rem 1.5rem',
              fontSize: '1rem',
              fontWeight: 600,
              background: loading ? '#ddd' : '#0066cc',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              cursor: loading ? 'not-allowed' : 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '0.5rem',
            }}
          >
            {loading === 'okta' ? 'Redirecting to Okta...' : 'Sign in with Okta'}
          </button>
        )}

        <div
          style={{
            marginTop: '1.5rem',
            padding: '1rem',
            background: 'var(--panel, #fff)',
            border: '1px solid var(--fog, #ddd)',
            borderRadius: '4px',
            fontSize: '0.85rem',
            color: 'var(--dim)',
          }}
        >
          <p style={{ margin: 0, lineHeight: '1.5' }}>
            {demoEnabled
              ? 'Use demo login to walk every route without Okta. Okta SSO still works when configured.'
              : 'You’ll be redirected to Okta to sign in, then brought back to LedgerLens.'}
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh' }} />}>
      <LoginPageContent />
    </Suspense>
  );
}
