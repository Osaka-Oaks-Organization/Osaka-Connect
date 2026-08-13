/**
 * VA API key client (Track B) — vendored for standalone GitLab CI.
 * Source of truth in monorepo: platform/packages/va-api
 */

export interface VAApiKeyConfig {
  baseUrl: string;
  apiKey: string;
}

export class VAApiKeyClient {
  constructor(private config: VAApiKeyConfig) {}

  async get<T = unknown>(path: string, personId?: string): Promise<T> {
    return this.request<T>('GET', path, undefined, personId);
  }

  async post<T = unknown>(path: string, body: unknown, personId?: string): Promise<T> {
    return this.request<T>('POST', path, body, personId);
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    personId?: string
  ): Promise<T> {
    const response = await fetch(`${this.config.baseUrl}${path}`, {
      method,
      headers: {
        apikey: this.config.apiKey,
        'Content-Type': 'application/json',
        ...(personId ? { 'X-Person-Id': personId } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });

    if (!response.ok) {
      throw new Error(`VA API request failed: ${response.status} ${response.statusText}`);
    }

    return response.json() as Promise<T>;
  }
}
