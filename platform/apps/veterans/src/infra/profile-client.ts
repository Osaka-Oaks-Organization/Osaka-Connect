export interface ProfileServiceConfig {
  baseUrl: string;
}

export interface Profile {
  person_id: string;
  display_name?: string;
  given_name?: string;
  family_name?: string;
  locale: 'en' | 'ja' | 'es';
  timezone: string;
  avatar_uri?: string;
  primary_email?: string;
  primary_phone?: string;
  preferences: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface AppGrant {
  grant_id: string;
  person_id: string;
  app_id: string;
  roles: string[];
  org_id?: string;
  granted_at: string;
  expires_at?: string;
  revoked_at?: string;
}

export class ProfileServiceClient {
  private config: ProfileServiceConfig;

  constructor(config: ProfileServiceConfig) {
    this.config = config;
  }

  async getProfile(personId: string): Promise<Profile> {
    const response = await fetch(`${this.config.baseUrl}/v1/profile/${personId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Profile fetch failed: ${response.status}`);
    }

    return response.json();
  }

  async checkAccess(personId: string, appId: string = 'veteransconnect'): Promise<AppGrant> {
    const response = await fetch(
      `${this.config.baseUrl}/v1/profile/${personId}/access/${appId}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Access check failed: ${response.status}`);
    }

    const data = await response.json();
    return data.grant;
  }

  async confirmVeteranStatus(personId: string, isVeteran: boolean): Promise<void> {
    const response = await fetch(
      `${this.config.baseUrl}/v1/profile/${personId}/veteran-status`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ is_veteran: isVeteran }),
      }
    );

    if (!response.ok) {
      throw new Error(`Veteran status update failed: ${response.status}`);
    }
  }
}
