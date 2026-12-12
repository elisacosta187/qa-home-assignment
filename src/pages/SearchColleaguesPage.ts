import { expect, Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { ColleagueCard } from '../components/ColleagueCard';

export const PAGE_SIZE = 12;

export type SearchTrigger = 'Search button' | 'Enter key';

/**
 * "Search colleagues": text search, filters, counter and results.
 * Exposes domain actions and readings; assertions stay in the steps.
 */
export class SearchColleaguesPage extends BasePage {
  readonly heading: Locator;
  readonly counter: Locator;
  readonly searchInput: Locator;
  readonly searchButton: Locator;
  readonly jobTitleFilter: Locator;
  readonly resetFiltersButton: Locator;
  readonly noResults: Locator;
  readonly cardLocator: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: /^Colleagues\b/ });
    // TO VERIFY: the counter sits next to the "Colleagues" title. Without a test id
    // we read the number from the title's container (fragile: ask for a data-testid).
    this.counter = page.getByTestId('colleagues-count').or(this.heading.locator('..')).first();
    this.searchInput = page
      .getByRole('textbox', { name: 'Name or role' })
      .or(page.getByPlaceholder('Name or role'))
      .first();
    this.searchButton = page.getByRole('button', { name: 'Search', exact: true });
    this.jobTitleFilter = page.getByRole('combobox', { name: 'Job title' });
    this.resetFiltersButton = page.getByRole('button', { name: 'Reset filters' });
    this.noResults = page.getByText('No results', { exact: true });
    // TO VERIFY: cards are expected as list items of the results list.
    this.cardLocator = page
      .getByTestId('colleague-card')
      .or(page.getByRole('main').getByRole('listitem'));
  }

  async open(): Promise<void> {
    await this.sidebar.open('Search colleagues');
    await expect(this.heading).toBeVisible();
  }

  async search(text: string, trigger: SearchTrigger = 'Search button'): Promise<void> {
    await this.searchInput.fill(text);
    if (trigger === 'Enter key') {
      await this.searchInput.press('Enter');
    } else {
      await this.searchButton.click();
    }
  }

  async filterByJobTitle(jobTitle: string): Promise<void> {
    // Works both with a native <select> and with a custom combobox + listbox.
    const isNativeSelect = await this.jobTitleFilter.evaluate((el) => el.tagName === 'SELECT');
    if (isNativeSelect) {
      await this.jobTitleFilter.selectOption({ label: jobTitle });
    } else {
      await this.jobTitleFilter.click();
      await this.page.getByRole('option', { name: jobTitle, exact: true }).click();
    }
  }

  async resetFilters(): Promise<void> {
    await this.resetFiltersButton.click();
  }

  /** Number shown by the counter next to "Colleagues". */
  async resultsCount(): Promise<number> {
    const text = await this.counter.innerText();
    const match = text.match(/\d+/);
    if (!match) throw new Error(`No number found in the results counter: "${text}"`);
    return Number(match[0]);
  }

  cards(): Promise<ColleagueCard[]> {
    return this.cardLocator.all().then((all) => all.map((c) => new ColleagueCard(c)));
  }

  async listedColleagues() {
    return Promise.all((await this.cards()).map((card) => card.details()));
  }

  /** First listed colleague who is not the logged-in user. */
  async pickColleague(): Promise<ColleagueCard> {
    await expect(this.cardLocator.first()).toBeVisible();
    for (const card of await this.cards()) {
      if (!(await card.isCurrentUser())) return card;
    }
    throw new Error('No colleague other than the current user is listed');
  }

  cardOf(name: string): ColleagueCard {
    return new ColleagueCard(
      this.cardLocator.filter({ has: this.page.getByText(name, { exact: true }) }).first(),
    );
  }
}
