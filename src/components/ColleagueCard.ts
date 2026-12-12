import { Locator } from '@playwright/test';

/**
 * One colleague in the results: initials, name and, for the logged-in user,
 * the "You" label. The card does not show the job title. Used by SearchColleaguesPage.
 */
export class ColleagueCard {
  readonly name: Locator;
  readonly youLabel: Locator;
  /** Covers the whole card. It has no accessible name, so it is found by role only. */
  readonly profileLink: Locator;

  constructor(readonly root: Locator) {
    this.name = root.getByRole('heading', { level: 4 });
    this.youLabel = root.getByText('You', { exact: true });
    this.profileLink = root.getByRole('link');
  }

  async displayName(): Promise<string> {
    return (await this.name.innerText()).trim();
  }

  async isCurrentUser(): Promise<boolean> {
    return (await this.youLabel.count()) > 0;
  }

  async open(): Promise<void> {
    await this.profileLink.click();
  }
}
