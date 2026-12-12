/**
 * Target environments. Select one with ENV=<name> (default: test).
 * BASE_URL, if set, overrides the environment URL (e.g. a preview deployment).
 */
export type EnvironmentName = 'test' | 'staging';

export interface Environment {
  name: EnvironmentName;
  baseURL: string;
}

const environments: Record<EnvironmentName, Environment> = {
  test: {
    name: 'test',
    baseURL: 'https://app.test.talentware.ai',
  },
  // Placeholder: no staging URL was provided for the assignment.
  staging: {
    name: 'staging',
    baseURL: 'https://app.staging.talentware.ai',
  },
};

export function getEnvironment(): Environment {
  const name = (process.env.ENV ?? 'test') as EnvironmentName;
  const env = environments[name];
  if (!env) {
    throw new Error(
      `Unknown ENV "${name}". Valid values: ${Object.keys(environments).join(', ')}`,
    );
  }
  return { ...env, baseURL: process.env.BASE_URL ?? env.baseURL };
}

/** Credentials of the Employee test user, read from env vars only. */
export function getCredentials(): { username: string; password: string } {
  const username = process.env.TW_USERNAME;
  const password = process.env.TW_PASSWORD;
  if (!username || !password) {
    throw new Error(
      'Missing TW_USERNAME / TW_PASSWORD. Set them in .env locally or as GitHub secrets in CI.',
    );
  }
  return { username, password };
}
