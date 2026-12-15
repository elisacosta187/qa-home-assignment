import { expect, Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { exactIgnoringCase } from '../support/text';

/** Public profile of a colleague (read-only for an Employee), or the logged-in user's own. */
export class ColleagueProfilePage extends BasePage {
  readonly name: Locator;
  /** On the user's own profile the title is "Your profile": the name is the heading next to the picture. */
  readonly myName: Locator;

  constructor(page: Page) {
    super(page);
    this.name = page.getByRole('heading', { level: 1 });
    this.myName = page.getByRole('main').getByRole('heading', { level: 4 });
  }

  /** Opens the logged-in user's own profile from the sidebar. */
  async openMine(): Promise<void> {
    await this.sidebar.open('My profile');
    await expect(this.page).toHaveURL(/\/profile\/me(\?|$)/);
    // The URL changes before the page: wait for a field that only profiles have.
    await expect(this.field('Organizational unit')).toBeVisible();
  }

  /** Label of a shared-information field in the "Info" box, e.g. "Geography". */
  field(label: string): Locator {
    return this.page.getByRole('main').getByRole('term').filter({ hasText: exactIgnoringCase(label) });
  }

  /** Value shown under a field label ("Not set" when the information is missing). */
  fieldValue(label: string): Locator {
    return this.field(label).locator('xpath=following-sibling::dd[1]');
  }
}
