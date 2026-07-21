import { AppealsService, ServiceHistoryService } from '@platform/va-api';
import { ProfileServiceClient } from '../infra/profile-client';
import { BenefitCaseRepository, BenefitCase } from '../domain/benefit-case';

export class VeteransService {
  constructor(
    private caseRepo: BenefitCaseRepository,
    private profileClient: ProfileServiceClient,
    private appealsService: AppealsService,
    private serviceHistoryService: ServiceHistoryService
  ) {}

  async syncAppeals(personId: string): Promise<BenefitCase[]> {
    await this.profileClient.checkAccess(personId, 'veteransconnect');

    const appeals = await this.appealsService.getAppeals({
      personId,
      assuranceLevel: 'high',
    });

    const cases: BenefitCase[] = [];
    for (const appeal of appeals) {
      const benefitCase = await this.caseRepo.createCase({
        person_id: personId,
        case_type: 'appeal',
        status: appeal.attributes.status,
        description: `Appeal: ${appeal.attributes.type}`,
        va_reference_id: appeal.id,
        metadata: {
          appeal_type: appeal.attributes.type,
          updated_at: appeal.attributes.updatedAt,
          events: appeal.attributes.events,
          synced_at: new Date().toISOString(),
        },
      });
      cases.push(benefitCase);
    }

    return cases;
  }

  async getServiceHistory(personId: string) {
    await this.profileClient.checkAccess(personId, 'veteransconnect');

    const history = await this.serviceHistoryService.getServiceHistory({
      personId,
      assuranceLevel: 'high',
    });

    return history;
  }

  async confirmVeteranStatus(personId: string): Promise<boolean> {
    await this.profileClient.checkAccess(personId, 'veteransconnect');

    try {
      const status = await this.serviceHistoryService.getVeteranStatus({
        personId,
        assuranceLevel: 'very_high',
      });

      const isVeteran = status.veteranStatus === 'confirmed';
      
      await this.profileClient.confirmVeteranStatus(personId, isVeteran);

      if (isVeteran) {
        await this.caseRepo.createCase({
          person_id: personId,
          case_type: 'eligibility',
          status: 'confirmed',
          description: 'Veteran Status Confirmed via VA API',
          metadata: {
            confirmed_at: status.confirmedAt,
            verification_source: 'va_api',
          },
        });
      }

      return isVeteran;
    } catch (error) {
      throw new Error('Failed to confirm veteran status');
    }
  }

  async getCasesForPerson(personId: string): Promise<BenefitCase[]> {
    await this.profileClient.checkAccess(personId, 'veteransconnect');

    return this.caseRepo.getCasesByPerson(personId);
  }

  async getAppealableIssues(personId: string) {
    await this.profileClient.checkAccess(personId, 'veteransconnect');

    return this.appealsService.getAppealableIssues({
      personId,
      assuranceLevel: 'high',
    });
  }
}
