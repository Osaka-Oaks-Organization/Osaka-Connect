'use client';

import { useCallback, useState, useEffect } from 'react';
import { usePlaidLink } from 'react-plaid-link';
import { useSession } from 'next-auth/react';

interface PlaidLinkButtonProps {
  onSuccess?: () => void;
  className?: string;
}

export function PlaidLinkButton({ onSuccess, className }: PlaidLinkButtonProps) {
  const { data: session } = useSession();
  const [linkToken, setLinkToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!session?.user?.personId) return;

    setLoading(true);
    setError(null);

    // Fetch link token
    fetch('/api/plaid/link-token', {
      method: 'POST',
      headers: {
        'x-user-id': session.user.personId,
      },
    })
      .then((res) => {
        if (!res.ok) throw new Error('Failed to create link token');
        return res.json();
      })
      .then((data) => {
        setLinkToken(data.link_token);
        setLoading(false);
      })
      .catch((err) => {
        console.error('Link token error:', err);
        setError(err.message);
        setLoading(false);
      });
  }, [session]);

  const handleSuccess = useCallback(
    async (public_token: string, metadata: any) => {
      try {
        setLoading(true);
        
        // Exchange public token for access token
        const response = await fetch('/api/plaid/exchange', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-user-id': session?.user?.personId || '',
          },
          body: JSON.stringify({ public_token }),
        });

        if (!response.ok) {
          throw new Error('Failed to exchange token');
        }

        const data = await response.json();
        
        console.log('Successfully linked:', data.institution_name);
        
        if (onSuccess) {
          onSuccess();
        } else {
          // Reload page to show new account
          window.location.reload();
        }
      } catch (err) {
        console.error('Exchange error:', err);
        setError('Failed to link account. Please try again.');
      } finally {
        setLoading(false);
      }
    },
    [session, onSuccess]
  );

  const handleExit = useCallback((err: any, metadata: any) => {
    if (err) {
      console.error('Link exit with error:', err);
      setError('Link flow was interrupted. Please try again.');
    }
  }, []);

  const config = {
    token: linkToken,
    onSuccess: handleSuccess,
    onExit: handleExit,
  };

  const { open, ready } = usePlaidLink(config);

  if (error) {
    return (
      <div className="text-sm text-red-600">
        {error}
        <button
          onClick={() => {
            setError(null);
            window.location.reload();
          }}
          className="ml-2 underline"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!linkToken || loading) {
    return (
      <button 
        disabled 
        className={
          className ||
          "px-6 py-3 text-sm font-medium text-gray-400 bg-gray-200 rounded-lg cursor-not-allowed"
        }
      >
        {loading ? 'Loading...' : 'Preparing...'}
      </button>
    );
  }

  return (
    <button
      onClick={() => open()}
      disabled={!ready}
      className={
        className ||
        "px-6 py-3 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors shadow-sm disabled:bg-gray-300 disabled:cursor-not-allowed"
      }
    >
      🏦 Connect Bank Account
    </button>
  );
}
