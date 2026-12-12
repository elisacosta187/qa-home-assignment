import { expect } from '@playwright/test';
import { Given, When, Then } from '../support/fixtures';
import { unmatchableText } from '../support/text';

const PAGE_SIZE = 12;
const PROFILES_TO_CHECK = 3;
const NOT_SET = /^not set$/i;

Given('I know the seniority of a listed colleague', async ({ page, searchPage, profilePage, ctx }) => {
  ctx.countBeforeFiltering = await searchPage.resultsCount();
  // Not everybody has a seniority: use the first listed colleague who does.
  const listed = (await searchPage.cards()).length;
  for (let i = 0; i < listed && !ctx.seniority; i++) {
    await (await searchPage.cards())[i].open();
    const value = profilePage.fieldValue('Seniority level');
    await expect(value).toBeVisible();
    const seniority = (await value.innerText()).trim();
    if (!NOT_SET.test(seniority)) ctx.seniority = seniority;
    await page.goBack();
    await expect(searchPage.heading).toBeVisible();
  }
  expect(ctx.seniority, 'at least one listed colleague should have a seniority').toBeTruthy();
});

When('I filter by that seniority', async ({ searchPage, ctx }) => {
  await searchPage.filterBy('Seniority', ctx.seniority!);
  await expect(searchPage.filter('Seniority')).toContainText(ctx.seniority!, { ignoreCase: true });
});

When('I filter by a seniority that no colleague has', async ({ searchPage }) => {
  // Not selectable from the list, so it is applied through the link of a filtered search.
  await searchPage.openFilteredBySeniority(unmatchableText());
});

When('I reset the filters', async ({ searchPage }) => {
  await searchPage.resetFilters();
});

Then('the counter shows fewer colleagues than before filtering', async ({ searchPage, ctx }) => {
  await expect.poll(() => searchPage.resultsCount()).toBeLessThan(ctx.countBeforeFiltering!);
  expect(await searchPage.resultsCount()).toBeGreaterThan(0);
});

Then('the number of cards matches the counter', async ({ searchPage }) => {
  const total = await searchPage.resultsCount();
  await expect(searchPage.cardLocator).toHaveCount(Math.min(total, PAGE_SIZE));
});

Then('the listed colleagues have that seniority in their profile', async ({ page, searchPage, profilePage, ctx }) => {
  // Cards do not show the seniority, so the first few profiles are opened to check it.
  const toCheck = Math.min((await searchPage.cards()).length, PROFILES_TO_CHECK);
  for (let i = 0; i < toCheck; i++) {
    await (await searchPage.cards())[i].open();
    await expect(profilePage.fieldValue('Seniority level')).toHaveText(ctx.seniority!, { ignoreCase: true });
    await page.goBack();
    await expect(searchPage.heading).toBeVisible();
  }
});

Then('no seniority filter is applied', async ({ searchPage }) => {
  await expect(searchPage.filter('Seniority')).toHaveText('Choose...');
});

Then('the counter shows the same number of colleagues as before filtering', async ({ searchPage, ctx }) => {
  await expect(searchPage.counter).toHaveText(String(ctx.countBeforeFiltering));
});
