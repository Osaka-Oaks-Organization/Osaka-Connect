import {
  createProfileClient,
  type ProfileClient,
  type ProfileResponse,
} from '@platform/profile-client';

let cached: ProfileClient | null = null;

export function getProfileClient(): ProfileClient {
  if (cached) return cached;
  cached = createProfileClient({
    baseUrl: process.env.PROFILE_SERVICE_URL ?? 'http://127.0.0.1:8787',
    token: process.env.PROFILE_SERVICE_TOKEN,
  });
  return cached;
}

export type { ProfileResponse };
