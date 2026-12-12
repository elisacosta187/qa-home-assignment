import { expect } from '@playwright/test';
import { Given } from '../support/fixtures';

Given('I am logged in as an employee', async ({ page, searchPage }) => {
  // The session comes from tests/auth.setup.ts; here we only check it is still valid.
  await page.goto('/');
  await expect(searchPage.sidebar.item('Search colleagues')).toBeVisible();
});

Given('I open the colleagues search from the sidebar', async ({ searchPage }) => {
  await searchPage.open();
});
