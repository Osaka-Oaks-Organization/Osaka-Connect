/**
 * Signed session cookie. Uses `jose` (Web Crypto) so the exact same code runs
 * in middleware on the edge runtime and in Node server components.
 *
 *   npm i jose
 *
 * Requires SESSION_SECRET (>= 32 chars) — you already have a 44-char one.
 */
import { SignJWT, jwtVerify, type JWTPayload } from 'jose';
import type { Role } from '@/routes/registry';

export const SESSION_COOKIE = 'oo_session';

const ALG = 'HS256';
const ISSUER = 'osakaoaks:veteransconnect';
/** 8 hours — matches a workday for staff; Login.gov re-auth is cheap. */
export const SESSION_MAX_AGE = 60 * 60 * 8;

export type Idp = 'okta' | 'login.gov' | 'id.me';

export interface SessionUser {
  sub: string;
  email: string;
  name?: string;
  roles: Role[];
  idp: Idp;
  /** Okta groups / Login.gov ACR, kept for audit and debugging. */
  claims?: Record<string, unknown>;
}

function secret(): Uint8Array {
  const value = process.env.SESSION_SECRET;
  if (!value || value.length < 32) {
    throw new Error('SESSION_SECRET is missing or shorter than 32 characters');
  }
  return new TextEncoder().encode(value);
}

export async function sealSession(
  user: SessionUser,
  maxAge: number = SESSION_MAX_AGE
): Promise<string> {
  return new SignJWT({ ...user } as unknown as JWTPayload)
    .setProtectedHeader({ alg: ALG })
    .setSubject(user.sub)
    .setIssuer(ISSUER)
    .setIssuedAt()
    .setExpirationTime(`${maxAge}s`)
    .sign(secret());
}

/** Returns null for missing, malformed, expired, or tampered tokens. */
export async function openSession(token?: string | null): Promise<SessionUser | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret(), { issuer: ISSUER });
    const roles = Array.isArray(payload.roles) ? (payload.roles as Role[]) : [];
    if (!payload.sub || typeof payload.email !== 'string') return null;
    return {
      sub: payload.sub,
      email: payload.email,
      name: typeof payload.name === 'string' ? payload.name : undefined,
      roles,
      idp: payload.idp as Idp,
      claims: (payload.claims as Record<string, unknown>) ?? undefined,
    };
  } catch {
    return null;
  }
}

export function sessionCookieOptions(maxAge: number = SESSION_MAX_AGE) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge,
  };
}

export function clearedCookieOptions() {
  return { ...sessionCookieOptions(0), maxAge: 0 };
}
