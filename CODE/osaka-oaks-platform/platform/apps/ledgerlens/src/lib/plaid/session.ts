import { auth } from '@/auth';

export async function requirePersonId(): Promise<string | null> {
  const session = await auth();
  return session?.user?.personId ?? session?.user?.id ?? null;
}

/** Stable Plaid client_user_id — never expose secrets, just a stable subject. */
export function plaidClientUserId(personId: string): string {
  return `ledgerlens:${personId}`;
}
