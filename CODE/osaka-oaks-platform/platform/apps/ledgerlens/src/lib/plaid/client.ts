import { Configuration, PlaidApi, PlaidEnvironments } from 'plaid';
import { getPlaidCredentials, plaidEnvName, type PlaidEnvName } from './config';

let cached: PlaidApi | undefined;
let cachedEnv: PlaidEnvName | undefined;

/** Singleton Plaid client — swap PLAID_ENV + PLAID_SECRET together for production. */
export function getPlaidClient(): PlaidApi {
  const env = plaidEnvName();
  if (cached && cachedEnv === env) return cached;

  const { clientId, secret, apiVersion } = getPlaidCredentials();
  const configuration = new Configuration({
    basePath: PlaidEnvironments[env] ?? PlaidEnvironments.sandbox,
    baseOptions: {
      headers: {
        'PLAID-CLIENT-ID': clientId,
        'PLAID-SECRET': secret,
        'Plaid-Version': apiVersion,
      },
    },
  });
  cached = new PlaidApi(configuration);
  cachedEnv = env;
  return cached;
}

export function resetPlaidClientForTests() {
  cached = undefined;
  cachedEnv = undefined;
}

export { plaidEnvName as PLAID_ENV };
