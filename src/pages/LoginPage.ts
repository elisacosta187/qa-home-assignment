import { Locator, Page } from '@playwright/test';

/** Used only by tests/auth.setup.ts: scenarios start from a saved session. */
export class LoginPage {
  readonly username: Locator;
  readonly password: Locator;
  readonly submit: Locator;

  constructor(private readonly page: Page) {
    // TO VERIFY on the real login form (labels and button text).
    this.username = page.getByLabel(/email|username/i);
    this.password = page.getByLabel(/password/i);
    this.submit = page.getByRole('button', { name: /log in|login|sign in/i });
  }

  async goto(): Promise<void> {
    await this.page.goto('/');
  }

  async login(username: string, password: string): Promise<void> {
    await this.username.fill(username);
    await this.password.fill(password);
    await this.submit.click();
  }
}
