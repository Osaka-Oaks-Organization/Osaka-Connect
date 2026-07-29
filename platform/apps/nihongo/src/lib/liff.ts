import liff from '@line/liff';

const LIFF_ID =
  process.env.NEXT_PUBLIC_LIFF_ID ||
  process.env.NEXT_PUBLIC_LINE_LIFF_ID ||
  '';

export interface LiffProfile {
  userId: string;
  displayName: string;
  pictureUrl?: string;
  statusMessage?: string;
}

let liffInitialized = false;

export async function initializeLiff(): Promise<boolean> {
  if (liffInitialized) {
    return true;
  }

  if (!LIFF_ID) {
    console.warn('LIFF_ID not configured');
    return false;
  }

  try {
    await liff.init({ liffId: LIFF_ID });
    liffInitialized = true;

    if (!liff.isLoggedIn()) {
      liff.login({ redirectUri: window.location.href });
      return false;
    }

    return true;
  } catch (error) {
    console.error('LIFF initialization failed:', error);
    return false;
  }
}

export async function getLiffProfile(): Promise<LiffProfile> {
  if (!liff.isLoggedIn()) {
    throw new Error('Not logged in to LINE');
  }

  const profile = await liff.getProfile();
  return {
    userId: profile.userId,
    displayName: profile.displayName,
    pictureUrl: profile.pictureUrl,
    statusMessage: profile.statusMessage,
  };
}

export function isLiffLoggedIn(): boolean {
  return liffInitialized && liff.isLoggedIn();
}

export function liffLogout() {
  if (liff.isLoggedIn()) {
    liff.logout();
    window.location.reload();
  }
}

export async function sendLiffMessage(message: string) {
  if (!liff.isInClient()) {
    console.warn('Not in LINE client');
    return false;
  }

  try {
    await liff.sendMessages([
      {
        type: 'text',
        text: message,
      },
    ]);
    return true;
  } catch (error) {
    console.error('Failed to send message:', error);
    return false;
  }
}

export function isInLiffBrowser(): boolean {
  return liffInitialized && liff.isInClient();
}

export async function getLiffOS(): Promise<string | null> {
  if (!liffInitialized) return null;
  return liff.getOS() ?? null;
}

export async function getLiffLanguage(): Promise<string> {
  if (!liffInitialized) return 'en';
  return liff.getLanguage();
}

export function closeLiffWindow() {
  if (liff.isInClient()) {
    liff.closeWindow();
  }
}

export async function openExternalWindow(url: string) {
  if (!liff.isInClient()) {
    window.open(url, '_blank');
    return;
  }

  liff.openWindow({
    url,
    external: true,
  });
}

export async function getAccessToken(): Promise<string | null> {
  if (!liff.isLoggedIn()) return null;
  return liff.getAccessToken();
}

export async function getIdToken(): Promise<string | null> {
  if (!liff.isLoggedIn()) return null;
  return liff.getIDToken();
}

export async function syncWithProfileService(profileServiceUrl: string): Promise<{ person_id: string }> {
  const profile = await getLiffProfile();

  const response = await fetch(`${profileServiceUrl}/v1/resolve`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      idp: 'line',
      external_sub: profile.userId,
      assurance_level: 'IAL1',
      display_name: profile.displayName,
      locale_hint: 'ja',
      allow_standalone_consumer: true,
    }),
  });

  if (!response.ok) {
    throw new Error('Failed to sync with Profile Service');
  }

  return response.json();
}
