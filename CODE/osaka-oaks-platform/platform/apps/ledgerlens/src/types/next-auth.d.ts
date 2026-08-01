import type { DefaultSession, DefaultUser } from 'next-auth';
import type { JWT as DefaultJWT } from 'next-auth/jwt';

declare module 'next-auth' {
  interface User extends DefaultUser {
    oktaSub?: string;
    groups?: string[];
    roles?: string[];
    givenName?: string;
    familyName?: string;
  }

  interface Session extends DefaultSession {
    user: DefaultSession['user'] & {
      id: string;
      oktaSub?: string;
      groups?: string[];
      roles?: string[];
      givenName?: string;
      familyName?: string;
    };
  }
}

declare module 'next-auth/jwt' {
  interface JWT extends DefaultJWT {
    id?: string;
    oktaSub?: string;
    groups?: string[];
    roles?: string[];
    givenName?: string;
    familyName?: string;
  }
}
