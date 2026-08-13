import { getProfileClient, type ProfileResponse } from '../infra/profile';

/** Min assurance for VeteransConnect citizen actions (ADR-0003). */
export const VETERANS_IAL_FLOOR = 'IAL2' as const;

export function canAccessConfirmedVeteranActions(profile: ProfileResponse): boolean {
  return getProfileClient().meetsAssurance(profile, VETERANS_IAL_FLOOR);
}

export async function resolveAfterFederalLogin(input: {
  idp: 'login_gov' | 'id_me' | 'okta';
  external_sub: string;
  assurance_level: 'IAL1' | 'IAL2' | 'IAL3';
  aal?: 'AAL1' | 'AAL2' | 'AAL3' | null;
  verified_email?: string | null;
  given_name?: string | null;
  family_name?: string | null;
  display_name?: string | null;
  allow_standalone_consumer?: boolean;
}): Promise<ProfileResponse> {
  return getProfileClient().resolve({
    ...input,
    allow_standalone_consumer: input.allow_standalone_consumer ?? input.idp === 'okta',
  });
}
