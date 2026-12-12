import { expect } from '@playwright/test';
import { Given, When, Then } from '../support/fixtures';
import { PAGE_SIZE, SearchTrigger } from '../pages/SearchColleaguesPage';
import { containsIgnoringCase, partOf, unmatchableText } from '../support/text';

Given('a colleague is listed', async ({ searchPage, ctx }) => {
  ctx.colleague = await (await searchPage.pickColleague()).details();
});

When(
  /^I search for part of their (name|job title) in (lower|upper) case using the (Search button|Enter key)$/,
  async ({ searchPage, ctx }, field: string, letterCase: string, trigger: string) => {
    const { name, jobTitle } = ctx.pickedColleague;
    const part = partOf(field === 'name' ? name : jobTitle);
    ctx.searchText = letterCase === 'upper' ? part.toUpperCase() : part.toLowerCase();
    await searchPage.search(ctx.searchText, trigger as SearchTrigger);
  },
);

When('I search for a name that no colleague has', async ({ searchPage, ctx }) => {
  ctx.searchText = unmatchableText();
  await searchPage.search(ctx.searchText);
});

Then('every listed colleague matches the search in name or job title', async ({ searchPage, ctx }) => {
  const searchText = ctx.searchText!;
  // Polling also waits for the results to refresh after the search.
  await expect
    .poll(async () => {
      const colleagues = await searchPage.listedColleagues();
      return (
        colleagues.length > 0 &&
        colleagues.every(
          (c) => containsIgnoringCase(c.name, searchText) || containsIgnoringCase(c.jobTitle, searchText),
        )
      );
    }, { message: `every card should contain "${searchText}" in name or job title` })
    .toBe(true);
});

Then('the counter shows at least one colleague', async ({ searchPage }) => {
  await expect.poll(() => searchPage.resultsCount()).toBeGreaterThan(0);
});

Then('the counter is consistent with the colleagues listed', async ({ searchPage }) => {
  const total = await searchPage.resultsCount();
  await expect(searchPage.cardLocator).toHaveCount(Math.min(total, PAGE_SIZE));
});

Then('I am told that there are no results', async ({ searchPage }) => {
  await expect(searchPage.noResults).toBeVisible();
});

Then('the counter shows {int} colleagues', async ({ searchPage }, expected: number) => {
  await expect.poll(() => searchPage.resultsCount()).toBe(expected);
});

Then('no colleague is listed', async ({ searchPage }) => {
  await expect(searchPage.cardLocator).toHaveCount(0);
});
