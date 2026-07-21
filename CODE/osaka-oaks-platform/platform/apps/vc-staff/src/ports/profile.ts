import {
  mapOktaClaims,
  systemRolesFromGroups,
  type MappedOktaIdentity,
} from '@platform/auth-okta';
import { getProfileClient, type ProfileResponse } from '../infra/profile';

export async function resolveAfterOktaLogin(
  claims: Record<string, unknown>,
): Promise<{ profile: ProfileResponse; identity: MappedOktaIdentity; roles: string[] }> {
  const identity = mapOktaClaims(claims);
  const profile = await getProfileClient().resolve({
    idp: 'okta',
    external_sub: identity.external_sub,
    assurance_level: identity.assurance_level,
    aal: identity.aal,
    verified_email: identity.verified_email,
    given_name: identity.given_name,
    family_name: identity.family_name,
    display_name: identity.display_name,
  });
  return {
    profile,
    identity,
    roles: systemRolesFromGroups(identity.groups),
  };
}
