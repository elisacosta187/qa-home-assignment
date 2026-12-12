import { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

/** Public profile of a colleague (read-only for an Employee). */
export class ColleagueProfilePage extends BasePage {
  readonly name: Locator;

  constructor(page: Page) {
    super(page);
    this.name = page.getByRole('heading', { level: 1 });
  }

  /** A shared-information field, found by its visible label (e.g. "Manager"). */
  field(label: string): Locator {
    return this.page.getByText(label, { exact: true });
  }

  text(value: string): Locator {
    return this.page.getByText(value, { exact: true }).first();
  }
}
