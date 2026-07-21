import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';

export default function OktaAuthCallback() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const handleCallback = async () => {
      try {
        const params = new URLSearchParams(window.location.search);
        const personId = params.get('person_id');
        const rolesParam = params.get('roles');
        const errorParam = params.get('error');

        if (errorParam) {
          setError('Authentication failed. Please try again.');
          setLoading(false);
          return;
        }

        if (!personId) {
          setError('No person ID received. Please try again.');
          setLoading(false);
          return;
        }

        sessionStorage.setItem('person_id', personId);
        
        if (rolesParam) {
          try {
            const roles = JSON.parse(rolesParam);
            sessionStorage.setItem('user_roles', JSON.stringify(roles));
          } catch (e) {
            console.error('Failed to parse roles:', e);
          }
        }
        
        const profileServiceUrl = process.env.NEXT_PUBLIC_PROFILE_SERVICE_URL || 'http://localhost:3100';
        const profileResponse = await fetch(`${profileServiceUrl}/v1/profile/${personId}`);
        
        if (!profileResponse.ok) {
          throw new Error('Failed to fetch profile');
        }

        const profile = await profileResponse.json();
        sessionStorage.setItem('user_profile', JSON.stringify(profile));

        const grantResponse = await fetch(
          `${profileServiceUrl}/v1/profile/${personId}/access/vc_staff`
        );
        
        if (grantResponse.ok) {
          const grantData = await grantResponse.json();
          if (grantData.grant) {
            sessionStorage.setItem('app_grant', JSON.stringify(grantData.grant));
          }
        }

        setTimeout(() => {
          router.push('/dashboard');
        }, 1000);
      } catch (err) {
        console.error('Auth callback error:', err);
        setError('An error occurred during authentication.');
        setLoading(false);
      }
    };

    if (router.isReady) {
      handleCallback();
    }
  }, [router.isReady, router]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="max-w-md w-full bg-white shadow-lg rounded-lg p-8">
          <div className="text-center">
            <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100">
              <svg className="h-6 w-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <h3 className="mt-4 text-lg font-medium text-gray-900">Authentication Error</h3>
            <p className="mt-2 text-sm text-gray-500">{error}</p>
            <button
              onClick={() => router.push('/')}
              className="mt-6 w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-[#007DC1] text-base font-medium text-white hover:bg-[#006BA6] focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:text-sm"
            >
              Return to Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full bg-white shadow-lg rounded-lg p-8">
        <div className="text-center">
          <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-blue-100">
            {loading ? (
              <svg className="animate-spin h-6 w-6 text-blue-600" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : (
              <svg className="h-6 w-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            )}
          </div>
          <h3 className="mt-4 text-lg font-medium text-gray-900">
            {loading ? 'Authenticating...' : 'Login Successful!'}
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            {loading ? 'Loading your profile and permissions' : 'Redirecting to dashboard'}
          </p>
        </div>
      </div>
    </div>
  );
}
