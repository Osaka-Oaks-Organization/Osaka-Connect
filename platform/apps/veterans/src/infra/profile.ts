import {
  createProfileClient,
  type ProfileClient,
  type ProfileResponse,
} from '@/lib/profile-client';

let cached: ProfileClient | null = null;

export function getProfileClient(): ProfileClient {
  if (cached) return cached;
  const baseUrl = process.env.PROFILE_SERVICE_URL ?? 'http://127.0.0.1:8787';
  const token = process.env.PROFILE_SERVICE_TOKEN ?? process.env.PROFILE_SERVICE_API_KEY;
  cached = createProfileClient({ baseUrl, token });
  return cached;
}

export type { ProfileResponse };
