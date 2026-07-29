import { VAApiKeyClient } from '../apikey-client';
import { VAForm } from '../types';

export class VAFormsService {
  private client: VAApiKeyClient;

  constructor(apiKey: string, baseUrl: string = 'https://sandbox-api.va.gov') {
    this.client = new VAApiKeyClient({
      baseUrl,
      apiKey,
    });
  }

  async getAllForms(personId?: string): Promise<VAForm[]> {
    const response = await this.client.get<{ data: VAForm[] }>(
      '/services/va_forms/v0/forms',
      personId
    );
    return response.data;
  }

  async getFormById(formId: string, personId?: string): Promise<VAForm> {
    const response = await this.client.get<{ data: VAForm }>(
      `/services/va_forms/v0/forms/${formId}`,
      personId
    );
    return response.data;
  }

  async searchForms(query: string, personId?: string): Promise<VAForm[]> {
    const response = await this.client.get<{ data: VAForm[] }>(
      `/services/va_forms/v0/forms?query=${encodeURIComponent(query)}`,
      personId
    );
    return response.data;
  }
}
