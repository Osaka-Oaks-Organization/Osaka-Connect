import { VAOAuthConfig, VARequestContext } from './types';

interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  scope: string;
}

export class VAOAuthClient {
  private config: VAOAuthConfig;
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;

  constructor(config: VAOAuthConfig) {
    this.config = {
      ...config,
      tokenEndpoint: config.tokenEndpoint || `${config.baseUrl}/oauth2/token`,
    };
  }

  private async ensureToken(): Promise<string> {
    const now = Date.now();
    
    if (this.accessToken && this.tokenExpiry > now + 60000) {
      return this.accessToken;
    }

    const params = new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
      scope: this.config.scopes.join(' '),
    });

    const response = await fetch(this.config.tokenEndpoint!, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });

    if (!response.ok) {
      throw new Error(`Token request failed: ${response.status} ${response.statusText}`);
    }

    const data = await response.json() as TokenResponse;
    this.accessToken = data.access_token;
    this.tokenExpiry = now + (data.expires_in * 1000);

    return this.accessToken;
  }

  async get<T = unknown>(path: string, context: VARequestContext): Promise<T> {
    const token = await this.ensureToken();
    
    const url = `${this.config.baseUrl}${path}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'X-Person-Id': context.personId,
        ...(context.veteranIcn && { 'X-VA-ICN': context.veteranIcn }),
      },
    });

    if (!response.ok) {
      throw new Error(`VA API request failed: ${response.status} ${response.statusText}`);
    }

    return response.json() as Promise<T>;
  }

  async post<T = unknown>(path: string, body: unknown, context: VARequestContext): Promise<T> {
    const token = await this.ensureToken();
    
    const url = `${this.config.baseUrl}${path}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'X-Person-Id': context.personId,
        ...(context.veteranIcn && { 'X-VA-ICN': context.veteranIcn }),
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw new Error(`VA API request failed: ${response.status} ${response.statusText}`);
    }

    return response.json() as Promise<T>;
  }

  async put<T = unknown>(path: string, body: unknown, context: VARequestContext): Promise<T> {
    const token = await this.ensureToken();
    
    const url = `${this.config.baseUrl}${path}`;
    const response = await fetch(url, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
        'X-Person-Id': context.personId,
        ...(context.veteranIcn && { 'X-VA-ICN': context.veteranIcn }),
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw new Error(`VA API request failed: ${response.status} ${response.statusText}`);
    }

    return response.json() as Promise<T>;
  }
}
