import { test, expect } from '../src/support/fixtures';
import { SearchColleaguesPage } from '../src/pages/SearchColleaguesPage';
import { ColleagueCard } from '../src/components/ColleagueCard';
import { unmatchableText } from '../src/support/text';

const PAGE_SIZE = 12;

// Scenarios: features/search-colleagues.feature
test.describe('Search colleagues by name or job title', { tag: '@search' }, () => {
  test.beforeEach(async ({ page, searchPage }) => {
    await test.step('Open the colleagues search from the sidebar', async () => {
      await page.goto('/');
      await searchPage.open();
    });
  });

  const examples: {
    field: string;
    valueOf: (card: ColleagueCard) => Promise<string>;
    inLetterCase: (text: string) => string;
    trigger: 'Search button' | 'Enter key';
  }[] = [
    { field: 'name', valueOf: (card) => card.displayName(), inLetterCase: (text) => text.toLowerCase(), trigger: 'Search button' },
    { field: 'job title', valueOf: (card) => card.jobTitleText(), inLetterCase: (text) => text.toUpperCase(), trigger: 'Enter key' },
  ];

  for (const { field, valueOf, inLetterCase, trigger } of examples) {
    test(`Find a colleague by part of their ${field}, whatever the letter case`, { tag: '@smoke' }, async ({ searchPage }) => {
      const { name, text } = await test.step(`Take part of the ${field} of a listed colleague`, async () => {
        const card = await searchPage.pickColleague({ withJobTitle: true });
        // Drop the last letter: a part, not the whole value.
        return { name: await card.displayName(), text: inLetterCase((await valueOf(card)).slice(0, -1).trim()) };
      });

      await test.step(`Search for "${text}" using the ${trigger}`, () => searchPage.search(text, trigger));

      await test.step('The counter shows at least one colleague', async () => {
        await expect(searchPage.searchBox).toHaveValue(text);
        await expect.poll(() => searchPage.resultsCount()).toBeGreaterThan(0);
      });

      await test.step('They are among the results', async () => {
        // Same order as the full list, where they were on the first page: they are on it here too.
        await expect(searchPage.cardLocator.getByRole('heading', { name, exact: true })).toBeVisible();
      });

      await test.step('Every listed colleague matches the search in name or job title', async () => {
        await expectEveryCardToMatch(searchPage, text);
      });

      await test.step('The counter is consistent with the colleagues listed', async () => {
        const total = await searchPage.resultsCount();
        await expect(searchPage.cardLocator).toHaveCount(Math.min(total, PAGE_SIZE));
      });
    });
  }

  test('A search that matches nobody tells me there are no results', { tag: '@regression' }, async ({ searchPage }) => {
    await test.step('Search for a name that no colleague has', () => searchPage.search(unmatchableText()));

    await test.step('"No results" is shown, the counter is 0 and no colleague is listed', async () => {
      await expect(searchPage.noResults).toBeVisible();
      await expect(searchPage.counter).toHaveText('0');
      await expect(searchPage.cardLocator).toHaveCount(0);
    });
  });

  test('Text in the middle of a word is matched', { tag: '@regression' }, async ({ searchPage }) => {
    const { name, text } = await test.step('Take text from the middle of the name of a listed colleague', async () => {
      const card = await searchPage.pickColleague();
      const name = await card.displayName();
      const longest = name.split(/\s+/).reduce((a, b) => (b.length > a.length ? b : a));
      // Without the first and the last letter, so neither "starts with" nor "ends with" can match.
      return { name, text: longest.slice(1, -1).toLowerCase() };
    });

    await test.step(`Search for "${text}"`, () => searchPage.search(text));

    await test.step('The colleague is among the results', async () => {
      await expect(searchPage.cardLocator.getByRole('heading', { name, exact: true })).toBeVisible();
    });
  });

  test('An empty search lists all colleagues', { tag: '@regression' }, async ({ searchPage }) => {
    const totalOnOpening = await searchPage.resultsCount();

    await test.step('Search for the name of a listed colleague', async () => {
      const name = await (await searchPage.pickColleague()).displayName();
      await searchPage.search(name);
      await expect.poll(() => searchPage.resultsCount()).toBeLessThan(totalOnOpening);
    });

    await test.step('Clear the search text and search again', () => searchPage.search(''));

    await test.step('The counter shows the same number of colleagues as when the page was opened', async () => {
      await expect(searchPage.counter).toHaveText(String(totalOnOpening));
    });
  });

  test('Search text that looks like code is treated as plain text', { tag: '@regression' }, async ({ page, searchPage }) => {
    const dialogs: string[] = [];
    page.on('dialog', async (dialog) => {
      dialogs.push(dialog.message());
      await dialog.dismiss();
    });

    await test.step('Search for "<script>alert(1)</script>"', () => searchPage.search('<script>alert(1)</script>'));

    await test.step('"No results" is shown and nothing is executed on the page', async () => {
      await expect(searchPage.noResults).toBeVisible();
      await expect(searchPage.searchBox).toHaveValue('<script>alert(1)</script>');
      expect(dialogs).toEqual([]);
    });
  });
});

/** Each card on the page has the text in its name or job title, whatever the letter case. */
async function expectEveryCardToMatch(searchPage: SearchColleaguesPage, text: string): Promise<void> {
  const notMatching: string[] = [];
  for (const card of await searchPage.cards()) {
    const shown = await card.searchableText();
    if (!shown.toLowerCase().includes(text.toLowerCase())) notMatching.push(shown);
  }
  expect(notMatching).toEqual([]);
}
