import { defineConfig, devices } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';
import dotenv from 'dotenv';
import path from 'path';
import { getEnvironment } from './config/environments';
import { STORAGE_STATE } from './config/paths';

dotenv.config({ path: path.resolve(__dirname, '.env'), quiet: true });

const env = getEnvironment();

// @manual scenarios are run by hand; @blocked ones need a feature missing from the test
// environment. Both are documented in the .feature files but never generated.
const bddTestDir = defineBddConfig({
  features: 'features/**/*.feature',
  steps: ['src/steps/**/*.ts', 'src/support/fixtures.ts'],
  tags: 'not @manual and not @blocked',
});

export default defineConfig({
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // Shared environment with real users: keep the load low.
  workers: process.env.CI ? 2 : undefined,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ...(process.env.CI ? ([['github']] as const) : []),
  ],
  use: {
    baseURL: env.baseURL,
    testIdAttribute: 'data-testid',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'setup',
      testDir: './tests',
      testMatch: /.*\.setup\.ts/,
    },
    {
      // Chromium only: the story has no browser-specific behaviour and the
      // environment is shared, so extra browsers would add time and flakiness, not value.
      name: 'chromium',
      testDir: bddTestDir,
      dependencies: ['setup'],
      use: { ...devices['Desktop Chrome'], storageState: STORAGE_STATE },
    },
  ],
});
