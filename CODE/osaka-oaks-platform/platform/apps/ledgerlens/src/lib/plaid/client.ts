import { Configuration, PlaidApi, PlaidEnvironments } from 'plaid';
import { getPlaidCredentials, plaidEnvName } from './config';

let cached: PlaidApi | undefined;

function basePathForEnv(): string {
  const env = plaidEnvName();
  return PlaidEnvironments[env] ?? PlaidEnvironments.sandbox;
}

/** Singleton Plaid client — swap PLAID_ENV to move sandbox → production. */
export function getPlaidClient(): PlaidApi {
  if (cached) return cached;
  const { clientId, secret, apiVersion } = getPlaidCredentials();
  const configuration = new Configuration({
    basePath: basePathForEnv(),
    baseOptions: {
      headers: {
        'PLAID-CLIENT-ID': clientId,
        'PLAID-SECRET': secret,
        'Plaid-Version': apiVersion,
      },
    },
  });
  cached = new PlaidApi(configuration);
  return cached;
}

export function resetPlaidClientForTests() {
  cached = undefined;
}
