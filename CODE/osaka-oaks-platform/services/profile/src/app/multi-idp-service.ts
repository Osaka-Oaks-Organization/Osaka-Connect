import { ProfileRepository } from '../domain/repository';
import { LoginGovService, LoginGovUserInfo } from '../infra/auth/logingov-service';
import { LineService, LineUserProfile, LineIdToken } from '../infra/auth/line-service';
import { OktaService, OktaUserInfo } from '../infra/auth/okta-service';
import { Person, Profile, IdentityLink, CreatePersonInput, Idp, Plane } from '../domain/types';

export class MultiIdpProfileService {
  constructor(
    private repository: ProfileRepository,
    private loginGovService: LoginGovService,
    private lineService: LineService,
    private oktaService: OktaService
  ) {}

  async getOrCreatePersonFromLoginGov(userInfo: LoginGovUserInfo): Promise<{ person: Person; profile: Profile; identity: IdentityLink }> {
    const existingPerson = await this.repository.findPersonByIdentity('login_gov', userInfo.sub);

    if (existingPerson) {
      const profile = await this.repository.getProfile(existingPerson.person_id);
      const identities = await this.repository.getIdentityLinks(existingPerson.person_id);
      const loginGovIdentity = identities.find(i => i.idp === 'login_gov' && i.external_sub === userInfo.sub);

      if (!profile || !loginGovIdentity) {
        throw new Error('Inconsistent data: person exists but profile or identity missing');
      }

      await this.repository.updateLastLogin(loginGovIdentity.link_id);

      return { person: existingPerson, profile, identity: loginGovIdentity };
    }

    const assuranceLevel = this.loginGovService.getAssuranceLevel(userInfo.ial, userInfo.aal);

    const input: CreatePersonInput = {
      idp: 'login_gov',
      external_sub: userInfo.sub,
      plane: 'veteran',
      assurance_level: assuranceLevel,
      verified_email: userInfo.email_verified ? userInfo.email : undefined,
      verified_phone: userInfo.phone_verified ? userInfo.phone : undefined,
      ial: userInfo.ial,
      aal: userInfo.aal,
      given_name: userInfo.given_name,
      family_name: userInfo.family_name,
      display_name: userInfo.given_name && userInfo.family_name
        ? `${userInfo.given_name} ${userInfo.family_name}`
        : undefined,
    };

    return await this.repository.createPersonWithIdentity(input);
  }

  async getOrCreatePersonFromLine(
    lineProfile: LineUserProfile,
    lineIdToken: LineIdToken
  ): Promise<{ person: Person; profile: Profile; identity: IdentityLink }> {
    const existingPerson = await this.repository.findPersonByIdentity('line', lineProfile.userId);

    if (existingPerson) {
      const profile = await this.repository.getProfile(existingPerson.person_id);
      const identities = await this.repository.getIdentityLinks(existingPerson.person_id);
      const lineIdentity = identities.find(i => i.idp === 'line' && i.external_sub === lineProfile.userId);

      if (!profile || !lineIdentity) {
        throw new Error('Inconsistent data: person exists but profile or identity missing');
      }

      await this.repository.updateLastLogin(lineIdentity.link_id);

      return { person: existingPerson, profile, identity: lineIdentity };
    }

    const assuranceLevel = this.lineService.getAssuranceLevel();

    const input: CreatePersonInput = {
      idp: 'line',
      external_sub: lineProfile.userId,
      plane: 'consumer',
      assurance_level: assuranceLevel,
      verified_email: lineIdToken.email_verified ? lineIdToken.email : undefined,
      display_name: lineProfile.displayName,
      locale: lineProfile.language === 'ja' ? 'ja' : 'en',
    };

    return await this.repository.createPersonWithIdentity(input);
  }

  async getOrCreatePersonFromOkta(userInfo: OktaUserInfo): Promise<{ person: Person; profile: Profile; identity: IdentityLink }> {
    const existingPerson = await this.repository.findPersonByIdentity('okta', userInfo.sub);

    if (existingPerson) {
      const profile = await this.repository.getProfile(existingPerson.person_id);
      const identities = await this.repository.getIdentityLinks(existingPerson.person_id);
      const oktaIdentity = identities.find(i => i.idp === 'okta' && i.external_sub === userInfo.sub);

      if (!profile || !oktaIdentity) {
        throw new Error('Inconsistent data: person exists but profile or identity missing');
      }

      await this.repository.updateLastLogin(oktaIdentity.link_id);

      return { person: existingPerson, profile, identity: oktaIdentity };
    }

    const assuranceLevel = this.oktaService.getAssuranceLevel(userInfo.email_verified);

    const input: CreatePersonInput = {
      idp: 'okta',
      external_sub: userInfo.sub,
      plane: 'workforce',
      assurance_level: assuranceLevel,
      verified_email: userInfo.email_verified ? userInfo.email : undefined,
      given_name: userInfo.given_name,
      family_name: userInfo.family_name,
      display_name: userInfo.name || 
        (userInfo.given_name && userInfo.family_name 
          ? `${userInfo.given_name} ${userInfo.family_name}` 
          : userInfo.preferred_username),
      locale: userInfo.locale?.startsWith('ja') ? 'ja' : 'en',
    };

    const result = await this.repository.createPersonWithIdentity(input);

    const roles = this.oktaService.determineRolesFromGroups(userInfo.groups);
    await this.repository.grantAppAccess({
      person_id: result.person.person_id,
      app_id: 'vc_staff',
      roles,
    });

    return result;
  }

  async getProfile(personId: string): Promise<Profile | null> {
    return await this.repository.getProfile(personId);
  }
}
