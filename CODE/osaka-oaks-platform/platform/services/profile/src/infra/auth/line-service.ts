export interface LineConfig {
  channelId: string;
  channelSecret: string;
  redirectUri: string;
}

export interface LineUserProfile {
  userId: string;
  displayName: string;
  pictureUrl?: string;
  statusMessage?: string;
  language?: string;
}

export interface LineTokenResponse {
  access_token: string;
  expires_in: number;
  id_token: string;
  refresh_token: string;
  scope: string;
  token_type: string;
}

export interface LineIdToken {
  sub: string;
  name: string;
  picture?: string;
  email?: string;
  email_verified?: boolean;
}

export class LineService {
  private config: LineConfig;
  private readonly authEndpoint = 'https://access.line.me/oauth2/v2.1/authorize';
  private readonly tokenEndpoint = 'https://api.line.me/oauth2/v2.1/token';
  private readonly profileEndpoint = 'https://api.line.me/v2/profile';
  private readonly verifyEndpoint = 'https://api.line.me/oauth2/v2.1/verify';

  constructor(config: LineConfig) {
    this.config = config;
  }

  getAuthorizationUrl(state: string, nonce: string, scope: string = 'profile openid email'): string {
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: this.config.channelId,
      redirect_uri: this.config.redirectUri,
      state,
      scope,
      nonce,
      prompt: 'consent',
    });

    return `${this.authEndpoint}?${params.toString()}`;
  }

  async exchangeCode(code: string): Promise<LineTokenResponse> {
    const params = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: this.config.redirectUri,
      client_id: this.config.channelId,
      client_secret: this.config.channelSecret,
    });

    const response = await fetch(this.tokenEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });

    if (!response.ok) {
      const error = await response.text();
      throw new Error(`LINE token exchange failed: ${response.status} ${error}`);
    }

    return response.json() as Promise<LineTokenResponse>;
  }

  async getUserProfile(accessToken: string): Promise<LineUserProfile> {
    const response = await fetch(this.profileEndpoint, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      },
    });

    if (!response.ok) {
      throw new Error(`LINE profile fetch failed: ${response.status}`);
    }

    return response.json() as Promise<LineUserProfile>;
  }

  async verifyAccessToken(accessToken: string): Promise<{ scope: string; client_id: string; expires_in: number }> {
    const params = new URLSearchParams({
      access_token: accessToken,
    });

    const response = await fetch(`${this.verifyEndpoint}?${params.toString()}`, {
      method: 'GET',
    });

    if (!response.ok) {
      throw new Error(`LINE token verification failed: ${response.status}`);
    }

    return response.json();
  }

  decodeIdToken(idToken: string): LineIdToken {
    try {
      const parts = idToken.split('.');
      if (parts.length !== 3) {
        throw new Error('Invalid JWT format');
      }

      const payload = Buffer.from(parts[1], 'base64').toString('utf-8');
      return JSON.parse(payload) as LineIdToken;
    } catch (error) {
      throw new Error(`Failed to decode LINE ID token: ${error}`);
    }
  }

  getAssuranceLevel(): 'low' | 'medium' {
    return 'low';
  }

  generateStateNonce(): { state: string; nonce: string } {
    const state = this.generateRandomString(32);
    const nonce = this.generateRandomString(32);
    return { state, nonce };
  }

  private generateRandomString(length: number): string {
    const charset = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    const randomValues = new Uint8Array(length);
    crypto.getRandomValues(randomValues);
    
    for (let i = 0; i < length; i++) {
      result += charset[randomValues[i] % charset.length];
    }
    
    return result;
  }
}
