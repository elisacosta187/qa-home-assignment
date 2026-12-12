import { expect } from '@playwright/test';
import { Given, Then } from '../support/fixtures';

Given('a colleague is listed', async ({ searchPage, ctx }) => {
  ctx.colleagueName = await (await searchPage.pickColleague()).displayName();
});

Then('I am told that there are no results', async ({ searchPage }) => {
  await expect(searchPage.noResults).toBeVisible();
});

Then('the counter shows {int} colleagues', async ({ searchPage }, expected: number) => {
  await expect(searchPage.counter).toHaveText(String(expected));
});

Then('no colleague is listed', async ({ searchPage }) => {
  await expect(searchPage.cardLocator).toHaveCount(0);
});
