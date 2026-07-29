import { VAOAuthClient } from '../oauth-client';
import { VARequestContext, DirectDeposit } from '../types';

export class DirectDepositService {
  private client: VAOAuthClient;

  constructor(clientId: string, clientSecret: string, baseUrl: string = 'https://sandbox-api.va.gov') {
    this.client = new VAOAuthClient({
      baseUrl,
      clientId,
      clientSecret,
      scopes: ['direct_deposit.read', 'direct_deposit.write'],
    });
  }

  async getDirectDeposit(context: VARequestContext): Promise<DirectDeposit> {
    const response = await this.client.get<{ data: { attributes: DirectDeposit } }>(
      '/services/direct_deposit/v0/payment_info',
      context
    );
    return response.data.attributes;
  }

  async updateDirectDeposit(depositInfo: DirectDeposit, context: VARequestContext): Promise<DirectDeposit> {
    const response = await this.client.put<{ data: { attributes: DirectDeposit } }>(
      '/services/direct_deposit/v0/payment_info',
      { data: { attributes: depositInfo } },
      context
    );
    return response.data.attributes;
  }
}
