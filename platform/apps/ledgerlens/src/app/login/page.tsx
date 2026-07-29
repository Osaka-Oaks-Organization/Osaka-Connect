/**
 * Login Page
 * Sign in with Okta OIDC
 */

'use client';

import { signIn } from 'next-auth/react';
import { Suspense, useState } from 'react';
import { useSearchParams } from 'next/navigation';

function LoginPageContent() {
  const [loading, setLoading] = useState(false);
  const searchParams = useSearchParams();
  const error = searchParams?.get('error');
  const callbackUrl = searchParams?.get('callbackUrl') || '/workspace';
  const isAdminRequired = error === 'AdminAccessRequired';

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
    <div style={{ 
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--bg, #f5f5f5)',
    }}>
      <div className="panel" style={{ 
        maxWidth: '420px',
        width: '100%',
        margin: '2rem',
        padding: '2rem',
      }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h1 style={{ 
            fontSize: '2rem',
            fontWeight: 700,
            marginBottom: '0.5rem',
          }}>
            LedgerLens
          </h1>
          <p style={{ 
            color: 'var(--dim)',
            fontSize: '0.95rem',
          }}>
            Financial clarity for your life
          </p>
        </div>

        {isAdminRequired && (
          <div style={{
            padding: '1rem',
            marginBottom: '1.5rem',
            background: '#fff3cd',
            border: '1px solid #ffc107',
            borderRadius: '4px',
            color: '#856404',
            fontSize: '0.9rem',
          }}>
            <strong>🔒 Administrator Access Required</strong>
            <br />
            This page requires administrator privileges. Please sign in with an admin account.
          </div>
        )}

        {error && !isAdminRequired && (
          <div style={{
            padding: '1rem',
            marginBottom: '1.5rem',
            background: '#fee',
            border: '1px solid #fcc',
            borderRadius: '4px',
            color: '#c00',
            fontSize: '0.9rem',
          }}>
            <strong>Authentication Error</strong>
            <br />
            {error === 'OAuthSignin' && 'Error starting OAuth sign-in flow'}
            {error === 'OAuthCallback' && 'Error during OAuth callback'}
            {error === 'OAuthCreateAccount' && 'Could not create account'}
            {error === 'Callback' && 'Error in callback handler'}
            {error === 'Default' && 'An unexpected error occurred'}
            {!['OAuthSignin', 'OAuthCallback', 'OAuthCreateAccount', 'Callback', 'Default', 'AdminAccessRequired'].includes(error) && error}
          </div>
        )}

        <button
          type="button"
          onClick={handleOktaLogin}
          disabled={loading}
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
            transition: 'background 0.2s',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
          }}
          onMouseOver={(e) => {
            if (!loading) {
              e.currentTarget.style.background = '#0052a3';
            }
          }}
          onMouseOut={(e) => {
            if (!loading) {
              e.currentTarget.style.background = '#0066cc';
            }
          }}
        >
          {loading ? (
            <>
              <span style={{ 
                display: 'inline-block',
                width: '16px',
                height: '16px',
                border: '2px solid rgba(255,255,255,0.3)',
                borderTopColor: '#fff',
                borderRadius: '50%',
                animation: 'spin 0.8s linear infinite',
              }} />
              Redirecting to Okta...
            </>
          ) : (
            <>
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path
                  d="M10 0C4.477 0 0 4.477 0 10s4.477 10 10 10 10-4.477 10-10S15.523 0 10 0zm0 18c-4.411 0-8-3.589-8-8s3.589-8 8-8 8 3.589 8 8-3.589 8-8 8z"
                  fill="currentColor"
                />
                <path
                  d="M10 5c-2.757 0-5 2.243-5 5s2.243 5 5 5 5-2.243 5-5-2.243-5-5-5zm0 8c-1.654 0-3-1.346-3-3s1.346-3 3-3 3 1.346 3 3-1.346 3-3 3z"
                  fill="currentColor"
                />
              </svg>
              Sign in with Okta
            </>
          )}
        </button>

        <div style={{
          marginTop: '1.5rem',
          padding: '1rem',
          background: 'var(--panel, #fff)',
          border: '1px solid var(--fog, #ddd)',
          borderRadius: '4px',
          fontSize: '0.85rem',
          color: 'var(--dim)',
        }}>
          <p style={{ margin: 0, lineHeight: '1.5' }}>
            You&apos;ll be securely redirected to Okta to sign in. After
            authentication, you&apos;ll be brought back to LedgerLens.
          </p>
        </div>

        <div style={{
          marginTop: '2rem',
          textAlign: 'center',
          fontSize: '0.85rem',
          color: 'var(--dim)',
        }}>
          <p style={{ margin: 0 }}>
            New to LedgerLens? Your account will be created automatically upon
            first sign-in.
          </p>
        </div>

        <style jsx>{`
          @keyframes spin {
            to {
              transform: rotate(360deg);
            }
          }
        `}</style>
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
