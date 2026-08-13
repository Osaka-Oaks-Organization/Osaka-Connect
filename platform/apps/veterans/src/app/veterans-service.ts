import { getProfileClient, type ProfileResponse } from '../infra/profile';
import { getBenefitCaseRepository } from '../infra/benefit-cases';
import type { BenefitCase } from '../domain/benefit-case';
import { canAccessConfirmedVeteranActions, VETERANS_IAL_FLOOR } from '../ports/profile';

/**
 * VeteransConnect domain orchestration.
 * Auth = federal IdP session; identity = Profile person_id; VA = Track B only.
 */
export class VeteransService {
  private cases = getBenefitCaseRepository();

  private async requireProfile(personId: string): Promise<ProfileResponse> {
    const profile = await getProfileClient().getProfile(personId);
    if (profile.status !== 'active') {
      throw new Error(`Person ${personId} is ${profile.status}`);
    }
    if (!canAccessConfirmedVeteranActions(profile)) {
      throw new Error(
        `Assurance floor not met: need ${VETERANS_IAL_FLOOR}, got ${profile.active_link?.assurance_level ?? 'none'}`
      );
    }
    return profile;
  }

  async getCasesForPerson(personId: string): Promise<BenefitCase[]> {
    await this.requireProfile(personId);
    return this.cases.getCasesByPerson(personId);
  }

  async recordConfirmation(
    personId: string,
    confirmed: boolean,
    metadata: Record<string, unknown> = {}
  ): Promise<BenefitCase> {
    await this.requireProfile(personId);
    return this.cases.createCase({
      person_id: personId,
      case_type: 'eligibility',
      status: confirmed ? 'confirmed' : 'unconfirmed',
      description: confirmed
        ? 'Veteran status confirmed (VA Confirmation API)'
        : 'Veteran status not confirmed',
      metadata: {
        ...metadata,
        verification_source: 'va_confirmation',
        checked_at: new Date().toISOString(),
      },
    });
  }
}

let service: VeteransService | null = null;

export function getVeteransService(): VeteransService {
  if (!service) service = new VeteransService();
  return service;
}
