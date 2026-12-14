import { chromium, expect, FullConfig } from '@playwright/test';
import { getCredentials } from '../../config/environments';
import { STORAGE_STATE } from '../../config/paths';
import { Sidebar } from '../components/Sidebar';
import { LoginPage } from '../pages/LoginPage';

/**
 * Logs in once per run and saves the session: scenarios start already authenticated.
 *
 * It is a global setup and not a setup test on purpose: Playwright writes the parameters of every
 * test action, so also the password typed by `fill`, in the HTML report (even when the test passes)
 * and in the traces. What runs here is not recorded.
 */
export default async function globalSetup(config: FullConfig): Promise<void> {
  const { username, password } = getCredentials();
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ baseURL: config.projects[0].use.baseURL });
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    try {
      await loginPage.login(username, password);
      await expect(new Sidebar(page).item('Search colleagues')).toBeVisible({ timeout: 30_000 });
    } catch {
      // The original error is dropped: its call log can contain the credentials.
      throw new Error('Login failed. Check TW_USERNAME / TW_PASSWORD and the locators in LoginPage.');
    }
    await page.context().storageState({ path: STORAGE_STATE });
  } finally {
    await browser.close();
  }
}
