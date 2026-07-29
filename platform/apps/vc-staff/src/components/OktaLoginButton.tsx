'use client';

interface OktaLoginButtonProps {
  profileServiceUrl?: string;
}

export function OktaLoginButton({
  profileServiceUrl = process.env.NEXT_PUBLIC_PROFILE_SERVICE_URL ||
    'http://localhost:3100',
}: OktaLoginButtonProps) {
  const handleLogin = () => {
    const returnUrl = encodeURIComponent(
      `${window.location.origin}/auth/callback`,
    );
    window.location.href = `${profileServiceUrl.replace(/\/$/, '')}/auth/okta/login?return_url=${returnUrl}`;
  };

  return (
    <button type="button" onClick={handleLogin} className="btn btn-ghost" style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.4)' }}>
      Sign in with Okta
    </button>
  );
}
