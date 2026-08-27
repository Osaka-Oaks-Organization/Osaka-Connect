/**
 * NextAuth HTTP handlers. Config lives in src/lib/auth.ts so demo login,
 * Okta, and server `auth()` share one instance.
 */
import { handlers } from '@/lib/auth';

export const { GET, POST } = handlers;
