import { expect } from '@playwright/test';
import { DataTable } from 'playwright-bdd';
import { When, Then } from '../support/fixtures';

When('I open their card', async ({ searchPage }) => {
  await (await searchPage.pickColleague()).open();
});

Then('I see their public profile with their name', async ({ profilePage, ctx }) => {
  await expect(profilePage.name).toHaveText(ctx.colleagueName!);
});

Then('the profile shows the shared information:', async ({ profilePage }, table: DataTable) => {
  for (const [label] of table.raw()) {
    await expect.soft(profilePage.field(label), `profile field "${label}"`).toBeVisible();
    await expect.soft(profilePage.fieldValue(label), `value of "${label}"`).not.toBeEmpty();
  }
});
