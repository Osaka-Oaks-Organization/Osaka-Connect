import { useRouter } from 'next/router';

interface OktaLoginButtonProps {
  profileServiceUrl?: string;
  onSuccess?: (personId: string, roles: string[]) => void;
}

export function OktaLoginButton({ 
  profileServiceUrl = process.env.NEXT_PUBLIC_PROFILE_SERVICE_URL || 'http://localhost:3100',
  onSuccess 
}: OktaLoginButtonProps) {
  const router = useRouter();

  const handleLogin = () => {
    const returnUrl = encodeURIComponent(window.location.origin + '/auth/callback');
    window.location.href = `${profileServiceUrl}/auth/okta/login?return_url=${returnUrl}`;
  };

  return (
    <button 
      onClick={handleLogin}
      className="flex items-center justify-center gap-2 px-6 py-3 bg-[#007DC1] text-white rounded-lg hover:bg-[#006BA6] transition-colors font-medium"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
        <path d="M11.999 0C5.382 0 0 5.382 0 12s5.382 12 11.999 12C18.616 24 24 18.618 24 12S18.616 0 11.999 0zm0 22.4c-5.744 0-10.399-4.655-10.399-10.4S6.255 1.6 11.999 1.6 22.399 6.255 22.399 12 17.744 22.4 11.999 22.4z"/>
        <path d="M15.469 9.684c-2.002 0-3.629 1.627-3.629 3.629s1.627 3.63 3.629 3.63 3.629-1.628 3.629-3.63-1.627-3.629-3.629-3.629zm-6.94 0c-2.003 0-3.63 1.627-3.63 3.629s1.627 3.63 3.63 3.63c2.001 0 3.628-1.628 3.628-3.63s-1.627-3.629-3.628-3.629z"/>
      </svg>
      Sign in with Okta
    </button>
  );
}
