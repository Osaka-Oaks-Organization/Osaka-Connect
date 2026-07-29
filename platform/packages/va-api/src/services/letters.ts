import { VAOAuthClient } from '../oauth-client';
import { VARequestContext, VALetter } from '../types';

export class VALettersService {
  private client: VAOAuthClient;

  constructor(clientId: string, clientSecret: string, baseUrl: string = 'https://sandbox-api.va.gov') {
    this.client = new VAOAuthClient({
      baseUrl,
      clientId,
      clientSecret,
      scopes: ['letters.read'],
    });
  }

  async getAvailableLetters(context: VARequestContext): Promise<VALetter[]> {
    const response = await this.client.get<{ data: { attributes: { letters: VALetter[] } } }>(
      '/services/veteran_verification/v1/letters',
      context
    );
    return response.data.attributes.letters;
  }

  async downloadLetter(letterType: string, context: VARequestContext): Promise<Blob> {
    const response = await fetch(
      `https://sandbox-api.va.gov/services/veteran_verification/v1/letters/${letterType}`,
      {
        method: 'GET',
        headers: {
          'X-Person-Id': context.personId,
        },
      }
    );

    if (!response.ok) {
      throw new Error(`Failed to download letter: ${response.status}`);
    }

    return response.blob();
  }
}
