import { VAApiKeyConfig } from './types';

export class VAApiKeyClient {
  private config: VAApiKeyConfig;

  constructor(config: VAApiKeyConfig) {
    this.config = config;
  }

  async get<T = unknown>(path: string, personId?: string): Promise<T> {
    const url = `${this.config.baseUrl}${path}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'apikey': this.config.apiKey,
        'Content-Type': 'application/json',
        ...(personId && { 'X-Person-Id': personId }),
      },
    });

    if (!response.ok) {
      throw new Error(`VA API request failed: ${response.status} ${response.statusText}`);
    }

    return response.json() as Promise<T>;
  }

  async post<T = unknown>(path: string, body: unknown, personId?: string): Promise<T> {
    const url = `${this.config.baseUrl}${path}`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'apikey': this.config.apiKey,
        'Content-Type': 'application/json',
        ...(personId && { 'X-Person-Id': personId }),
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      throw new Error(`VA API request failed: ${response.status} ${response.statusText}`);
    }

    return response.json() as Promise<T>;
  }
}
