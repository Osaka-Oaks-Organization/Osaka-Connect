import { Issuer, Client, generators, TokenSet } from 'openid-client';

export interface OktaConfig {
  domain: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export interface OktaUserInfo {
  sub: string;
  name?: string;
  given_name?: string;
  family_name?: string;
  email?: string;
  email_verified?: boolean;
  locale?: string;
  zoneinfo?: string;
  preferred_username?: string;
  groups?: string[];
}

export class OktaService {
  private client: Client | null = null;
  private config: OktaConfig;

  constructor(config: OktaConfig) {
    this.config = config;
  }

  async initialize(): Promise<void> {
    const issuerUrl = `https://${this.config.domain}/oauth2/default`;
    const issuer = await Issuer.discover(issuerUrl);
    
    this.client = new issuer.Client({
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
      redirect_uris: [this.config.redirectUri],
      response_types: ['code'],
    });
  }

  getAuthorizationUrl(options: {
    state: string;
    nonce: string;
    scope?: string;
  }): string {
    if (!this.client) {
      throw new Error('OktaService not initialized');
    }

    const scope = options.scope || 'openid profile email groups';

    return this.client.authorizationUrl({
      scope,
      state: options.state,
      nonce: options.nonce,
      response_mode: 'query',
    });
  }

  async handleCallback(params: Record<string, string>, checks: { state: string; nonce: string }): Promise<TokenSet> {
    if (!this.client) {
      throw new Error('OktaService not initialized');
    }

    const tokenSet = await this.client.callback(
      this.config.redirectUri,
      params,
      checks
    );

    return tokenSet;
  }

  async getUserInfo(accessToken: string): Promise<OktaUserInfo> {
    if (!this.client) {
      throw new Error('OktaService not initialized');
    }

    const userinfo = await this.client.userinfo(accessToken);
    return userinfo as OktaUserInfo;
  }

  decodeIdToken(idToken: string): OktaUserInfo {
    if (!this.client) {
      throw new Error('OktaService not initialized');
    }

    const claims = this.client.decodeIdToken(idToken);
    return claims as OktaUserInfo;
  }

  async verifyToken(idToken: string, nonce: string): Promise<OktaUserInfo> {
    if (!this.client) {
      throw new Error('OktaService not initialized');
    }

    const tokenSet = await this.client.validateIdToken(
      { id_token: idToken },
      nonce,
      'id_token',
      Date.now() / 1000
    );

    return tokenSet.claims() as OktaUserInfo;
  }

  getAssuranceLevel(emailVerified?: boolean): 'low' | 'medium' {
    return emailVerified ? 'medium' : 'low';
  }

  determineRolesFromGroups(groups?: string[]): string[] {
    if (!groups || groups.length === 0) {
      return ['user'];
    }

    const roles: string[] = [];

    if (groups.includes('Admins') || groups.includes('admin')) {
      roles.push('admin');
    }
    if (groups.includes('Staff') || groups.includes('staff')) {
      roles.push('staff');
    }
    if (groups.includes('Managers') || groups.includes('manager')) {
      roles.push('manager');
    }
    
    if (roles.length === 0) {
      roles.push('user');
    }

    return roles;
  }

  generateStateNonce(): { state: string; nonce: string } {
    return {
      state: generators.state(),
      nonce: generators.nonce(),
    };
  }
}
