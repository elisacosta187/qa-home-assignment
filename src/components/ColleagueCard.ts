import { Locator } from '@playwright/test';

export interface ColleagueDetails {
  name: string;
  jobTitle: string;
}

/**
 * One colleague in the results: initials, name, job title and, for the
 * logged-in user, the "You" label. Used by SearchColleaguesPage.
 */
export class ColleagueCard {
  readonly name: Locator;
  readonly jobTitle: Locator;
  readonly youLabel: Locator;

  constructor(readonly root: Locator) {
    // TO VERIFY on the real DOM: the name is expected to be the card heading.
    this.name = root.getByRole('heading').or(root.getByTestId('colleague-name')).first();
    this.jobTitle = root.getByTestId('colleague-role').or(root.locator('p')).first();
    this.youLabel = root.getByText('You', { exact: true });
  }

  async details(): Promise<ColleagueDetails> {
    return {
      name: (await this.name.innerText()).trim(),
      jobTitle: (await this.jobTitle.innerText()).trim(),
    };
  }

  async isCurrentUser(): Promise<boolean> {
    return (await this.youLabel.count()) > 0;
  }

  async open(): Promise<void> {
    await this.name.click();
  }
}
