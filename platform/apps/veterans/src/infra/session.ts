import type { AssuranceLevel, Aal, Idp } from '@/types/profile';

export const SESSION_COOKIE = 'vc_session';

export interface VeteransSession {
  person_id: string;
  idp: Idp;
  assurance_level: AssuranceLevel;
  aal: Aal | null;
  display_name: string | null;
  verified_email: string | null;
  plane?: 'workforce' | 'citizen';
  roles?: string[];
  exp: number;
}

function secretBytes(): Uint8Array {
  const s = process.env.SESSION_SECRET;
  const raw = s && s.length >= 16 ? s : 'dev-only-session-secret-change-me';
  if ((!s || s.length < 16) && process.env.NODE_ENV === 'production') {
    throw new Error('SESSION_SECRET must be set (≥16 chars) in production');
  }
  return new TextEncoder().encode(raw);
}

function b64urlEncode(data: ArrayBuffer | Uint8Array | string): string {
  const bytes =
    typeof data === 'string'
      ? new TextEncoder().encode(data)
      : data instanceof Uint8Array
        ? data
        : new Uint8Array(data);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function b64urlDecode(str: string): Uint8Array {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + pad;
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function sign(payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    secretBytes().buffer as ArrayBuffer,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  return b64urlEncode(sig);
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function encodeSession(session: Omit<VeteransSession, 'exp'>): Promise<string> {
  const duration = Number(process.env.SESSION_DURATION_SECONDS ?? 3600);
  const full: VeteransSession = {
    ...session,
    exp: Math.floor(Date.now() / 1000) + duration,
  };
  const body = b64urlEncode(JSON.stringify(full));
  const sig = await sign(body);
  return `${body}.${sig}`;
}

export async function decodeSession(
  token: string | undefined | null
): Promise<VeteransSession | null> {
  if (!token) return null;
  const [body, sig] = token.split('.');
  if (!body || !sig) return null;
  const expected = await sign(body);
  if (!timingSafeEqual(sig, expected)) return null;
  try {
    const json = new TextDecoder().decode(b64urlDecode(body));
    const raw = JSON.parse(json) as VeteransSession;
    if (!raw.person_id || !raw.exp || raw.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return raw;
  } catch {
    return null;
  }
}

export function sessionCookieOptions(maxAgeSec?: number) {
  const maxAge = maxAgeSec ?? Number(process.env.SESSION_DURATION_SECONDS ?? 3600);
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge,
  };
}
