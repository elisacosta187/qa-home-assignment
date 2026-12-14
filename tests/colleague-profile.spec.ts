import { test, expect } from '../src/support/fixtures';

// Scenarios: features/colleague-profile.feature
test.describe('Recognise a colleague and open their public profile', { tag: '@profile' }, () => {
  test.beforeEach(async ({ page, searchPage }) => {
    await test.step('Open the colleagues search from the sidebar', async () => {
      await page.goto('/');
      await searchPage.open();
    });
  });

  test("Open a colleague's public profile from the results", { tag: '@smoke' }, async ({ searchPage, profilePage }) => {
    const card = await test.step('Pick a listed colleague', () => searchPage.pickColleague());

    const name = await card.displayName();

    await test.step('Open their card', () => card.open());

    await test.step('The public profile shows their name', async () => {
      await expect(profilePage.name).toHaveText(name);
    });

    await test.step('The profile shows the shared information', async () => {
      // Only the fields every profile has: the others (e.g. manager, tenure) are hidden when missing.
      for (const label of ['Organizational unit', 'Seniority level', 'Geography']) {
        await expect.soft(profilePage.field(label), `profile field "${label}"`).toBeVisible();
        await expect.soft(profilePage.fieldValue(label), `value of "${label}"`).not.toBeEmpty();
      }
    });
  });
});
