import 'next-auth';
import 'next-auth/jwt';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      email?: string | null;
      name?: string | null;
      image?: string | null;
      oktaSub: string;
      groups: string[];
      roles: string[];
      givenName: string;
      familyName: string;
      isDemo?: boolean;
    };
  }

  interface User {
    id: string;
    email?: string | null;
    name?: string | null;
    image?: string | null;
    oktaSub?: string;
    groups?: string[];
    roles?: string[];
    givenName?: string;
    familyName?: string;
    isDemo?: boolean;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id?: string;
    oktaSub?: string;
    groups?: string[];
    roles?: string[];
    givenName?: string;
    familyName?: string;
    isDemo?: boolean;
  }
}
