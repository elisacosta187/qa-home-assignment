import { test, expect } from '../src/support/fixtures';
import { SearchColleaguesPage } from '../src/pages/SearchColleaguesPage';
import { ColleagueProfilePage } from '../src/pages/ColleagueProfilePage';
import { unmatchableText } from '../src/support/text';

const PAGE_SIZE = 12;
const PROFILES_TO_CHECK = 3;

// Scenarios: features/filters-sorting-pagination.feature
test.describe('Narrow and organise the colleagues list', { tag: '@filters' }, () => {
  test.beforeEach(async ({ page, searchPage }) => {
    await test.step('Open the colleagues search from the sidebar', async () => {
      await page.goto('/');
      await searchPage.open();
    });
  });

  test('Filtering by seniority lists only the colleagues with that seniority', { tag: '@smoke' }, async ({ searchPage, profilePage }) => {
    const totalBefore = await searchPage.resultsCount();

    const seniority = await test.step('Read the seniority of a listed colleague', () =>
      seniorityOfAListedColleague(searchPage, profilePage));

    await test.step(`Filter by seniority "${seniority}"`, () => searchPage.filterBy('Seniority', seniority));

    await test.step('The counter shows fewer colleagues than before', async () => {
      await expect.poll(() => searchPage.resultsCount()).toBeLessThan(totalBefore);
      expect(await searchPage.resultsCount()).toBeGreaterThan(0);
    });

    await test.step('The number of cards matches the counter', async () => {
      const total = await searchPage.resultsCount();
      await expect(searchPage.cardLocator).toHaveCount(Math.min(total, PAGE_SIZE));
    });

    await test.step('The first listed colleagues have that seniority in their profile', async () => {
      // Cards do not show the seniority, so a few profiles are opened to check it.
      const toCheck = Math.min((await searchPage.cards()).length, PROFILES_TO_CHECK);
      for (let i = 0; i < toCheck; i++) {
        await searchPage.openProfile(i);
        await expect(profilePage.fieldValue('Seniority level')).toHaveText(seniority, { ignoreCase: true });
        await searchPage.goBackToResults();
      }
    });
  });

  test('A filter that matches nobody tells me there are no results', { tag: '@regression' }, async ({ searchPage }) => {
    await test.step('Filter by a seniority that no colleague has', () =>
      // Not selectable from the list, so it is applied through the link of a filtered search.
      searchPage.openFilteredBySeniority(unmatchableText()));

    await test.step('"No results" is shown, the counter is 0 and no colleague is listed', async () => {
      await expect(searchPage.noResults).toBeVisible();
      await expect(searchPage.counter).toHaveText('0');
      await expect(searchPage.cardLocator).toHaveCount(0);
    });
  });

  test('Resetting the filters brings back all the colleagues', { tag: '@regression' }, async ({ searchPage, profilePage }) => {
    const totalBefore = await searchPage.resultsCount();

    const seniority = await test.step('Read the seniority of a listed colleague', () =>
      seniorityOfAListedColleague(searchPage, profilePage));

    await test.step(`Filter by seniority "${seniority}"`, async () => {
      await searchPage.filterBy('Seniority', seniority);
      await expect.poll(() => searchPage.resultsCount()).toBeLessThan(totalBefore);
    });

    await test.step('Reset the filters', () => searchPage.resetFilters());

    await test.step('No filter is applied and all the colleagues are back', async () => {
      await expect(searchPage.filter('Seniority')).toHaveText('Choose...');
      await expect(searchPage.counter).toHaveText(String(totalBefore));
    });
  });
});

/**
 * The environment is shared and its data changes: the value to filter by is read from the
 * profile of the first listed colleague who has a seniority, never hard-coded.
 */
async function seniorityOfAListedColleague(
  searchPage: SearchColleaguesPage,
  profilePage: ColleagueProfilePage,
): Promise<string> {
  const listed = (await searchPage.cards()).length;
  for (let i = 0; i < listed; i++) {
    await searchPage.openProfile(i);
    const value = profilePage.fieldValue('Seniority level');
    await value.waitFor();
    const seniority = (await value.innerText()).trim();
    await searchPage.goBackToResults();
    if (!/^not set$/i.test(seniority)) return seniority;
  }
  throw new Error('No listed colleague has a seniority');
}
