import { test as setup, expect } from '@playwright/test';
import { getCredentials } from '../config/environments';
import { STORAGE_STATE } from '../config/paths';
import { LoginPage } from '../src/pages/LoginPage';
import { Sidebar } from '../src/components/Sidebar';

// Logs in once per run and saves the session: scenarios start already authenticated.
setup('authenticate as employee', async ({ page }) => {
  const { username, password } = getCredentials();
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(username, password);
  await expect(new Sidebar(page).item('Search colleagues')).toBeVisible();
  await page.context().storageState({ path: STORAGE_STATE });
});
