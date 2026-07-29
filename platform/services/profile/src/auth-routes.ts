import { Hono } from 'hono';
import { setCookie, getCookie, deleteCookie } from 'hono/cookie';
import type { ProfileStore } from './store/types.js';
import { resolveIdentity } from './linking.js';

interface AuthServices {
  loginGov?: {
    getAuthUrl: (state: string, nonce: string) => string;
    handleCallback: (params: Record<string, string>, state: string, nonce: string) => Promise<{
      sub: string;
      email?: string;
      email_verified?: boolean;
      given_name?: string;
      family_name?: string;
      ial?: string;
      aal?: string;
    }>;
  };
  line?: {
    getAuthUrl: (state: string, nonce: string) => string;
    handleCallback: (code: string) => Promise<{
      userId: string;
      displayName: string;
      pictureUrl?: string;
      email?: string;
      email_verified?: boolean;
      language?: string;
    }>;
  };
  okta?: {
    getAuthUrl: (state: string, nonce: string) => string;
    handleCallback: (params: Record<string, string>, state: string, nonce: string) => Promise<{
      sub: string;
      email?: string;
      email_verified?: boolean;
      given_name?: string;
      family_name?: string;
      name?: string;
      preferred_username?: string;
      groups?: string[];
    }>;
  };
}

export function createAuthRoutes(store: ProfileStore, services: AuthServices) {
  const app = new Hono();

  // Login.gov routes
  if (services.loginGov) {
    app.get('/login.gov/login', async (c) => {
      const state = crypto.randomUUID();
      const nonce = crypto.randomUUID();
      
      setCookie(c, 'logingov_state', state, { httpOnly: true, secure: true, maxAge: 600, sameSite: 'Lax' });
      setCookie(c, 'logingov_nonce', nonce, { httpOnly: true, secure: true, maxAge: 600, sameSite: 'Lax' });

      const authUrl = services.loginGov.getAuthUrl(state, nonce);
      return c.redirect(authUrl);
    });

    app.get('/login.gov/callback', async (c) => {
      const state = getCookie(c, 'logingov_state');
      const nonce = getCookie(c, 'logingov_nonce');

      if (!state || !nonce) {
        return c.json({ error: 'Missing state or nonce' }, 400);
      }

      try {
        const params = Object.fromEntries(new URL(c.req.url).searchParams.entries());
        const userInfo = await services.loginGov!.handleCallback(params, state, nonce);

        const result = await resolveIdentity(store, {
          idp: 'login_gov',
          external_sub: userInfo.sub,
          assurance_level: userInfo.ial === 'http://idmanagement.gov/ns/assurance/ial/2' ? 'IAL2' : 'IAL1',
          aal: userInfo.aal?.includes('aal/2') ? 'AAL2' : 'AAL1',
          verified_email: userInfo.email_verified ? userInfo.email : null,
          given_name: userInfo.given_name,
          family_name: userInfo.family_name,
          allow_standalone_consumer: false,
        });

        deleteCookie(c, 'logingov_state');
        deleteCookie(c, 'logingov_nonce');

        return c.json({ person_id: result.person_id, profile: result.profile });
      } catch (error) {
        console.error('Login.gov callback error:', error);
        return c.json({ error: 'Authentication failed' }, 500);
      }
    });
  }

  // LINE routes
  if (services.line) {
    app.get('/line/login', async (c) => {
      const state = crypto.randomUUID();
      const nonce = crypto.randomUUID();
      
      setCookie(c, 'line_state', state, { httpOnly: true, secure: true, maxAge: 600, sameSite: 'Lax' });
      setCookie(c, 'line_nonce', nonce, { httpOnly: true, secure: true, maxAge: 600, sameSite: 'Lax' });

      const authUrl = services.line.getAuthUrl(state, nonce);
      return c.redirect(authUrl);
    });

    app.get('/line/callback', async (c) => {
      const state = getCookie(c, 'line_state');
      const nonce = getCookie(c, 'line_nonce');
      const code = c.req.query('code');

      if (!state || !nonce || !code) {
        return c.json({ error: 'Missing required parameters' }, 400);
      }

      const receivedState = c.req.query('state');
      if (receivedState !== state) {
        return c.json({ error: 'State mismatch' }, 400);
      }

      try {
        const lineProfile = await services.line!.handleCallback(code);

        const result = await resolveIdentity(store, {
          idp: 'line',
          external_sub: lineProfile.userId,
          assurance_level: 'IAL1',
          verified_email: lineProfile.email_verified ? lineProfile.email : null,
          display_name: lineProfile.displayName,
          locale_hint: lineProfile.language === 'ja' ? 'ja' : 'en',
          allow_standalone_consumer: true,
        });

        deleteCookie(c, 'line_state');
        deleteCookie(c, 'line_nonce');

        return c.json({ person_id: result.person_id, profile: result.profile });
      } catch (error) {
        console.error('LINE callback error:', error);
        return c.json({ error: 'Authentication failed' }, 500);
      }
    });
  }

  // Okta routes
  if (services.okta) {
    app.get('/okta/login', async (c) => {
      const state = crypto.randomUUID();
      const nonce = crypto.randomUUID();
      
      setCookie(c, 'okta_state', state, { httpOnly: true, secure: true, maxAge: 600, sameSite: 'Lax' });
      setCookie(c, 'okta_nonce', nonce, { httpOnly: true, secure: true, maxAge: 600, sameSite: 'Lax' });

      const authUrl = services.okta.getAuthUrl(state, nonce);
      return c.redirect(authUrl);
    });

    app.get('/okta/callback', async (c) => {
      const state = getCookie(c, 'okta_state');
      const nonce = getCookie(c, 'okta_nonce');

      if (!state || !nonce) {
        return c.json({ error: 'Missing state or nonce' }, 400);
      }

      try {
        const params = Object.fromEntries(new URL(c.req.url).searchParams.entries());
        const userInfo = await services.okta!.handleCallback(params, state, nonce);

        const result = await resolveIdentity(store, {
          idp: 'okta',
          external_sub: userInfo.sub,
          assurance_level: userInfo.email_verified ? 'IAL2' : 'IAL1',
          verified_email: userInfo.email_verified ? userInfo.email : null,
          given_name: userInfo.given_name,
          family_name: userInfo.family_name,
          display_name: userInfo.name || userInfo.preferred_username,
          allow_standalone_consumer: false,
        });

        deleteCookie(c, 'okta_state');
        deleteCookie(c, 'okta_nonce');

        return c.json({ person_id: result.person_id, profile: result.profile, roles: userInfo.groups });
      } catch (error) {
        console.error('Okta callback error:', error);
        return c.json({ error: 'Authentication failed' }, 500);
      }
    });
  }

  return app;
}
