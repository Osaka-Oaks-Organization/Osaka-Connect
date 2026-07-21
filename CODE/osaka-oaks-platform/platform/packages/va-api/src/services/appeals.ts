import { VAOAuthClient } from '../oauth-client';
import { VARequestContext, AppealStatus } from '../types';

export class AppealsService {
  private client: VAOAuthClient;

  constructor(clientId: string, clientSecret: string, baseUrl: string = 'https://sandbox-api.va.gov') {
    this.client = new VAOAuthClient({
      baseUrl,
      clientId,
      clientSecret,
      scopes: ['appeals.read'],
    });
  }

  async getAppeals(context: VARequestContext): Promise<AppealStatus[]> {
    const response = await this.client.get<{ data: AppealStatus[] }>(
      '/services/appeals/v1/appeals',
      context
    );
    return response.data;
  }

  async getAppealById(appealId: string, context: VARequestContext): Promise<AppealStatus> {
    const response = await this.client.get<{ data: AppealStatus }>(
      `/services/appeals/v1/appeals/${appealId}`,
      context
    );
    return response.data;
  }

  async getAppealableIssues(context: VARequestContext): Promise<unknown[]> {
    const response = await this.client.get<{ data: unknown[] }>(
      '/services/appeals/v2/appealable_issues',
      context
    );
    return response.data;
  }
}
