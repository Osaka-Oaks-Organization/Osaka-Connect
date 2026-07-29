import {
  mapLineProfile,
  resolveInputFromLineIdentity,
} from '@platform/auth-line';
import { getProfileClient, type ProfileResponse } from '../infra/profile';

/** After BFF verified LINE access token / ID token. */
export async function resolveAfterLineLogin(profile: {
  userId: string;
  displayName?: string;
  pictureUrl?: string;
}): Promise<ProfileResponse> {
  const identity = mapLineProfile(profile);
  return getProfileClient().resolve(resolveInputFromLineIdentity(identity));
}

/** Link LINE onto an existing person (e.g. after Login.gov session). */
export async function linkLineToPerson(
  personId: string,
  profile: { userId: string; displayName?: string; pictureUrl?: string },
): Promise<ProfileResponse> {
  const identity = mapLineProfile(profile);
  return getProfileClient().resolve(
    resolveInputFromLineIdentity(identity, { attach_to_person_id: personId }),
  );
}
