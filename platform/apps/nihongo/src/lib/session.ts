import { cookies } from 'next/headers';

export const PERSON_COOKIE = 'person_id';

/** Read person_id from the httpOnly session cookie (App Router). */
export function getPersonIdFromCookies(): string | null {
  const value = cookies().get(PERSON_COOKIE)?.value?.trim();
  return value || null;
}

export function requirePersonId(): string {
  const id = getPersonIdFromCookies();
  if (!id) {
    throw new SessionError('Not signed in', 401);
  }
  return id;
}

export class SessionError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = 'SessionError';
  }
}
