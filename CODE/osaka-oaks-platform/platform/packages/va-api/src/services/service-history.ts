import { VAOAuthClient } from '../oauth-client';
import { VARequestContext, ServiceHistory } from '../types';

export class ServiceHistoryService {
  private client: VAOAuthClient;

  constructor(clientId: string, clientSecret: string, baseUrl: string = 'https://sandbox-api.va.gov') {
    this.client = new VAOAuthClient({
      baseUrl,
      clientId,
      clientSecret,
      scopes: ['service_history.read', 'veteran_status.read'],
    });
  }

  async getServiceHistory(context: VARequestContext): Promise<ServiceHistory> {
    const response = await this.client.get<{ data: { attributes: ServiceHistory } }>(
      '/services/veteran_verification/v1/service_history',
      context
    );
    return response.data.attributes;
  }

  async getVeteranStatus(context: VARequestContext): Promise<{ veteranStatus: string; confirmedAt: string }> {
    const response = await this.client.get<{ data: { attributes: { veteranStatus: string; confirmedAt: string } } }>(
      '/services/veteran_verification/v1/status',
      context
    );
    return response.data.attributes;
  }
}
