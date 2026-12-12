import { expect } from '@playwright/test';
import { Given, When, Then } from '../support/fixtures';
import { containsIgnoringCase, partOf } from '../support/text';

Given('I have searched for part of their name', async ({ searchPage, ctx }) => {
  const { name } = ctx.pickedColleague;
  ctx.searchText = partOf(name);
  await searchPage.search(ctx.searchText);
  // Wait for the search to apply before taking the "before filtering" count.
  await expect(searchPage.cardOf(name).root).toBeVisible();
  await expect
    .poll(async () =>
      (await searchPage.listedColleagues()).every(
        (c) => containsIgnoringCase(c.name, ctx.searchText!) || containsIgnoringCase(c.jobTitle, ctx.searchText!),
      ),
    )
    .toBe(true);
  ctx.countBeforeFiltering = await searchPage.resultsCount();
});

When('I filter by their job title', async ({ searchPage, ctx }) => {
  await searchPage.filterByJobTitle(ctx.pickedColleague.jobTitle);
});

Then('every listed colleague has their job title and matches the search', async ({ searchPage, ctx }) => {
  const { jobTitle } = ctx.pickedColleague;
  const searchText = ctx.searchText!;
  await expect
    .poll(async () => {
      const colleagues = await searchPage.listedColleagues();
      return (
        colleagues.length > 0 &&
        colleagues.every(
          (c) =>
            c.jobTitle === jobTitle &&
            (containsIgnoringCase(c.name, searchText) || containsIgnoringCase(c.jobTitle, searchText)),
        )
      );
    }, { message: `every card should have job title "${jobTitle}" and match "${searchText}"` })
    .toBe(true);
});

Then('the counter shows no more colleagues than before filtering', async ({ searchPage, ctx }) => {
  const count = await searchPage.resultsCount();
  expect(count).toBeGreaterThan(0);
  expect(count).toBeLessThanOrEqual(ctx.countBeforeFiltering!);
});
