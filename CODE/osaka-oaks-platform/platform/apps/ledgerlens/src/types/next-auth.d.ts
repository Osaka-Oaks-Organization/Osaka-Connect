import type { DefaultSession, DefaultUser } from 'next-auth';
import type { JWT as DefaultJWT } from 'next-auth/jwt';

declare module 'next-auth' {
  interface User extends DefaultUser {
    oktaSub?: string;
    groups?: string[];
    roles?: string[];
    givenName?: string;
    familyName?: string;
    personId?: string | null;
    displayName?: string | null;
    avatarUri?: string | null;
    profileError?: boolean;
  }

  interface Session extends DefaultSession {
    profileError?: boolean;
    user: DefaultSession['user'] & {
      id: string;
      oktaSub?: string;
      groups?: string[];
      roles?: string[];
      givenName?: string;
      familyName?: string;
      personId?: string | null;
      displayName?: string | null;
      avatarUri?: string | null;
    };
  }
}

declare module 'next-auth/jwt' {
  interface JWT extends DefaultJWT {
    id?: string;
    personId?: string | null;
    oktaSub?: string;
    groups?: string[];
    roles?: string[];
    givenName?: string;
    familyName?: string;
    displayName?: string | null;
    avatarUri?: string | null;
    profileError?: boolean;
  }
}
