import { expect } from '@playwright/test';
import { DataTable } from 'playwright-bdd';
import { When, Then } from '../support/fixtures';

When('I open their card', async ({ searchPage, ctx }) => {
  await searchPage.cardOf(ctx.pickedColleague.name).open();
});

Then('I see their public profile with their name and job title', async ({ profilePage, ctx }) => {
  const { name, jobTitle } = ctx.pickedColleague;
  await expect(profilePage.name).toHaveText(name);
  await expect(profilePage.text(jobTitle)).toBeVisible();
});

Then('the profile shows the shared information:', async ({ profilePage }, table: DataTable) => {
  for (const [label] of table.raw()) {
    await expect.soft(profilePage.field(label), `profile field "${label}"`).toBeVisible();
  }
});
