import { expect, Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { ColleagueCard } from '../components/ColleagueCard';
import { exactIgnoringCase } from '../support/text';

/**
 * "Search colleagues": search text, filters, counter and results.
 * Exposes domain actions and readings; assertions stay in the tests.
 */
export class SearchColleaguesPage extends BasePage {
  readonly heading: Locator;
  readonly counter: Locator;
  readonly filtersForm: Locator;
  readonly searchBox: Locator;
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
    // The "Name or role" field: "Name or role" is only its placeholder, its label is "Search".
    this.searchBox = this.filtersForm.getByRole('searchbox', { name: 'Search', exact: true });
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
    // The first results are loaded after the title: wait for them before searching.
    await expect(this.counter).toHaveText(/^\d+$/);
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
   * Types the text in the "Name or role" field and runs the search, with the "Search" button or
   * the Enter key. Typing alone does not search.
   */
  async search(text: string, using: 'Search button' | 'Enter key' = 'Search button'): Promise<void> {
    await this.searchBox.fill(text);
    await this.waitForResults(
      () => (using === 'Enter key' ? this.searchBox.press('Enter') : this.searchButton.click()),
      (url) => (url.searchParams.get('nameOrRole') ?? '') === text,
    );
  }

  /**
   * Selects one option and applies it: filters take effect only after "Search".
   * Letter case is ignored: the profile says "Senior specialist", the filter "Senior Specialist".
   */
  async filterBy(label: string, value: string): Promise<void> {
    // The list loads only the first options (30 job titles): the value is typed in its search box.
    const popupSearch = this.page.getByRole('dialog').getByRole('combobox');
    // A click made before the page is interactive is lost: retry until the list opens.
    await expect(async () => {
      if (!(await popupSearch.isVisible())) await this.filter(label).click();
      await expect(popupSearch).toBeVisible({ timeout: 2_000 });
    }).toPass();
    await popupSearch.fill(value);
    await this.page.getByRole('option', { name: exactIgnoringCase(value) }).click();
    await this.page.keyboard.press('Escape');
    await this.waitForResults(() => this.searchButton.click());
  }

  /**
   * Runs the action that starts a search and waits until the page shows its results: until then
   * the cards of the previous search are still listed.
   */
  private async waitForResults(
    startSearch: () => Promise<void>,
    isThisSearch: (url: URL) => boolean = () => true,
  ): Promise<void> {
    const response = this.page.waitForResponse((r) => {
      const url = new URL(r.url());
      return url.pathname === '/api/employees/search' && url.searchParams.has('showMe') && isThisSearch(url);
    });
    await startSearch();
    const { totalElements } = (await (await response).json()) as { totalElements: number };
    await expect(this.counter).toHaveText(String(totalElements));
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

  /** First listed colleague who is not the logged-in user and, if asked, has a job title. */
  async pickColleague({ withJobTitle = false } = {}): Promise<ColleagueCard> {
    for (const card of await this.cards()) {
      if (await card.isCurrentUser()) continue;
      if (!withJobTitle || (await card.jobTitleText())) return card;
    }
    throw new Error('No suitable colleague other than the current user is listed');
  }

  /** Two listed colleagues (not the logged-in user) with different job titles. */
  async pickColleaguesWithDifferentJobTitles(): Promise<[ColleagueCard, ColleagueCard]> {
    const first = await this.pickColleague({ withJobTitle: true });
    const firstJobTitle = (await first.jobTitleText()).toLowerCase();
    for (const card of await this.cards()) {
      if (await card.isCurrentUser()) continue;
      const jobTitle = (await card.jobTitleText()).toLowerCase();
      if (jobTitle && jobTitle !== firstJobTitle) return [first, card];
    }
    throw new Error('The listed colleagues do not have two different job titles');
  }
}
