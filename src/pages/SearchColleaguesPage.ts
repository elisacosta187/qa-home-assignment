import { expect, Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { ColleagueCard } from '../components/ColleagueCard';
import { exactIgnoringCase } from '../support/text';

/**
 * "Search colleagues": filters, counter and results.
 * Exposes domain actions and readings; assertions stay in the tests.
 *
 * The "Name or role" text field and the "Job title" filter described in the story are
 * not in the test environment, so they have no locator here (see the @blocked scenarios).
 */
export class SearchColleaguesPage extends BasePage {
  readonly heading: Locator;
  readonly counter: Locator;
  readonly filtersForm: Locator;
  readonly searchButton: Locator;
  readonly resetFiltersButton: Locator;
  readonly noResults: Locator;
  readonly cardLocator: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { name: 'Colleagues', exact: true });
    // The counter is an unlabelled badge right after the title (ask for a data-testid).
    this.counter = this.heading.locator('xpath=following-sibling::*[1]');
    this.filtersForm = page.getByRole('search');
    this.searchButton = this.filtersForm.getByRole('button', { name: 'Search', exact: true });
    this.resetFiltersButton = this.filtersForm.getByRole('button', { name: 'Reset filters' });
    this.noResults = page.getByText('No results', { exact: true });
    // Some filters are list items too: only the cards contain a heading.
    this.cardLocator = page
      .getByRole('main')
      .getByRole('listitem')
      .filter({ has: page.getByRole('heading', { level: 4 }) });
  }

  async open(): Promise<void> {
    await this.sidebar.open('Search colleagues');
    await expect(this.heading).toBeVisible();
  }

  /**
   * A filter, found through its visible label. getByLabel / the accessible name cannot be
   * used: the labels of Seniority, Geography and Manager point to an id that does not exist.
   */
  filter(label: string): Locator {
    return this.filtersForm
      .locator('label')
      .filter({ hasText: exactIgnoringCase(label) })
      .locator('..')
      // The open popup adds a second combobox (its search box): keep only the button.
      .locator('button[role="combobox"]');
  }

  /**
   * Selects one option and applies it: filters take effect only after "Search".
   * Letter case is ignored: the profile says "Senior specialist", the filter "Senior Specialist".
   */
  async filterBy(label: string, value: string): Promise<void> {
    const option = this.page.getByRole('option', { name: exactIgnoringCase(value) });
    // A click made before the page is interactive is lost: retry until the list opens.
    await expect(async () => {
      if (!(await option.isVisible())) await this.filter(label).click();
      await expect(option).toBeVisible({ timeout: 2_000 });
    }).toPass();
    await option.click();
    await this.page.keyboard.press('Escape');
    await this.searchButton.click();
  }

  /** Opens the page with a seniority already applied, as from a shared link. */
  async openFilteredBySeniority(seniority: string): Promise<void> {
    await this.page.goto(`/en/platform/search/colleagues?seniority=${encodeURIComponent(seniority)}`);
  }

  async resetFilters(): Promise<void> {
    await this.resetFiltersButton.click();
  }

  /** Number shown by the counter next to "Colleagues". */
  async resultsCount(): Promise<number> {
    const text = (await this.counter.innerText()).trim();
    if (!/^\d+$/.test(text)) throw new Error(`The results counter is not a number: "${text}"`);
    return Number(text);
  }

  async cards(): Promise<ColleagueCard[]> {
    await expect(this.cardLocator.first()).toBeVisible();
    return (await this.cardLocator.all()).map((card) => new ColleagueCard(card));
  }

  /** Opens the profile of the colleague at the given position in the list. */
  async openProfile(index: number): Promise<void> {
    await (await this.cards())[index].open();
  }

  async goBackToResults(): Promise<void> {
    await this.page.goBack();
    await expect(this.heading).toBeVisible();
  }

  /** First listed colleague who is not the logged-in user. */
  async pickColleague(): Promise<ColleagueCard> {
    for (const card of await this.cards()) {
      if (!(await card.isCurrentUser())) return card;
    }
    throw new Error('No colleague other than the current user is listed');
  }
}
