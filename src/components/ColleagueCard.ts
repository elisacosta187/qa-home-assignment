import { Locator } from '@playwright/test';

/**
 * One colleague in the results: initials, name, job title and, for the logged-in user,
 * the "You" label. Used by SearchColleaguesPage.
 */
export class ColleagueCard {
  /** Avatar with the initials: no role or label, found by its place after the link (ask for a data-testid). */
  readonly initials: Locator;
  readonly name: Locator;
  readonly jobTitle: Locator;
  readonly youLabel: Locator;
  /** Covers the whole card. It has no accessible name, so it is found by role only. */
  readonly profileLink: Locator;

  constructor(readonly root: Locator) {
    this.initials = root.locator('a + span');
    this.name = root.getByRole('heading', { level: 4 });
    this.jobTitle = root.getByRole('paragraph');
    this.youLabel = root.getByText('You', { exact: true });
    this.profileLink = root.getByRole('link');
  }

  async displayName(): Promise<string> {
    return (await this.name.innerText()).trim();
  }

  /** The job title shown on the card, or an empty string when the colleague has none. */
  async jobTitleText(): Promise<string> {
    return (await this.jobTitle.count()) ? (await this.jobTitle.innerText()).trim() : '';
  }

  /** Name and job title: the text the search is matched against. */
  async searchableText(): Promise<string> {
    return `${await this.displayName()} | ${await this.jobTitleText()}`;
  }

  async isCurrentUser(): Promise<boolean> {
    return (await this.youLabel.count()) > 0;
  }

  async open(): Promise<void> {
    await this.profileLink.click();
  }
}
