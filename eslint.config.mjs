import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import playwright from 'eslint-plugin-playwright';

export default tseslint.config(
  { ignores: ['node_modules', '.features-gen', 'playwright-report', 'test-results'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    ...playwright.configs['flat/recommended'],
    files: ['src/**/*.ts', 'tests/**/*.ts'],
  },
  {
    rules: {
      // Steps share data through ScenarioContext; values are set by earlier steps.
      '@typescript-eslint/no-non-null-assertion': 'off',
    },
  },
  {
    // playwright-bdd step bodies run inside the generated tests.
    files: ['src/steps/**/*.ts'],
    rules: { 'playwright/no-standalone-expect': 'off' },
  },
);
