import { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { exactIgnoringCase } from '../support/text';

/** Public profile of a colleague (read-only for an Employee). */
export class ColleagueProfilePage extends BasePage {
  readonly name: Locator;

  constructor(page: Page) {
    super(page);
    this.name = page.getByRole('heading', { level: 1 });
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
