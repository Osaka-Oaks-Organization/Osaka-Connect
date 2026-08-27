// TODO: Re-enable when @platform/va-api is implemented
// import { BenefitsClaimsService, DirectDepositService, VALettersService } from '@platform/va-api';
import { ProfileServiceClient } from '../infra/profile-client';
import { LedgerRepository, LedgerEntry } from '../domain/ledger-entry';

export class LedgerService {
  constructor(
    private ledgerRepo: LedgerRepository,
    private profileClient: ProfileServiceClient,
    // private benefitsClaimsService: BenefitsClaimsService,
    // private directDepositService: DirectDepositService,
    // private lettersService: VALettersService
  ) {}

  // TODO: Re-enable when @platform/va-api is implemented
  /*
  async syncVAClaims(personId: string): Promise<LedgerEntry[]> {
    await this.profileClient.checkAccess(personId, 'ledgerlens');

    const claims = await this.benefitsClaimsService.getClaims({
      personId,
      assuranceLevel: 'high',
    });

    const entries: LedgerEntry[] = [];
    for (const claim of claims) {
      const entry = await this.ledgerRepo.createEntry({
        person_id: personId,
        entry_type: 'va_claim',
        description: `VA Claim: ${claim.attributes.claimType}`,
        source_reference: claim.id,
        currency: 'USD',
        metadata: {
          claim_status: claim.attributes.status,
          claim_date: claim.attributes.claimDate,
          synced_at: new Date().toISOString(),
        },
      });
      entries.push(entry);
    }

    return entries;
  }

  async getDirectDepositInfo(personId: string) {
    await this.profileClient.checkAccess(personId, 'ledgerlens');

    const depositInfo = await this.directDepositService.getDirectDeposit({
      personId,
      assuranceLevel: 'very_high',
    });

    await this.ledgerRepo.createEntry({
      person_id: personId,
      entry_type: 'va_deposit',
      description: 'Direct Deposit Info Retrieved',
      currency: 'USD',
      metadata: {
        account_type: depositInfo.accountType,
        institution: depositInfo.financialInstitutionName,
        accessed_at: new Date().toISOString(),
      },
    });

    return depositInfo;
  }

  async getAvailableLetters(personId: string) {
    await this.profileClient.checkAccess(personId, 'ledgerlens');

    const letters = await this.lettersService.getAvailableLetters({
      personId,
      assuranceLevel: 'high',
    });

    return letters;
  }
  */

  async getLedgerForPerson(personId: string): Promise<LedgerEntry[]> {
    await this.profileClient.checkAccess(personId, 'ledgerlens');

    return this.ledgerRepo.getEntriesByPerson(personId);
  }
}
