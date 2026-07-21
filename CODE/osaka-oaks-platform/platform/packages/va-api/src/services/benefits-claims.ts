import { VAOAuthClient } from '../oauth-client';
import { VARequestContext, BenefitsClaim } from '../types';

export class BenefitsClaimsService {
  private client: VAOAuthClient;

  constructor(clientId: string, clientSecret: string, baseUrl: string = 'https://sandbox-api.va.gov') {
    this.client = new VAOAuthClient({
      baseUrl,
      clientId,
      clientSecret,
      scopes: ['benefits.read', 'benefits.write'],
    });
  }

  async getClaims(context: VARequestContext): Promise<BenefitsClaim[]> {
    const response = await this.client.get<{ data: BenefitsClaim[] }>(
      '/services/claims/v2/veterans/claims',
      context
    );
    return response.data;
  }

  async getClaimById(claimId: string, context: VARequestContext): Promise<BenefitsClaim> {
    const response = await this.client.get<{ data: BenefitsClaim }>(
      `/services/claims/v2/veterans/claims/${claimId}`,
      context
    );
    return response.data;
  }

  async submitClaim(claimData: unknown, context: VARequestContext): Promise<BenefitsClaim> {
    const response = await this.client.post<{ data: BenefitsClaim }>(
      '/services/claims/v2/veterans/claims',
      claimData,
      context
    );
    return response.data;
  }
}
