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
      for (const label of ['Organizational unit', 'Job title', 'Seniority level', 'Geography']) {
        await expect.soft(profilePage.field(label), `profile field "${label}"`).toBeVisible();
        await expect.soft(profilePage.fieldValue(label), `value of "${label}"`).not.toBeEmpty();
      }
    });
  });

  test('I recognise myself in the results', { tag: '@regression' }, async ({ searchPage, profilePage }) => {
    const myName = await test.step('Read my name from my profile', async () => {
      await profilePage.openMine();
      const name = (await profilePage.myName.innerText()).trim();
      await searchPage.open();
      return name;
    });

    await test.step(`Search for my own name "${myName}"`, () => searchPage.search(myName));

    await test.step('My card is labelled "You" and no other colleague is', async () => {
      await expect(searchPage.searchBox).toHaveValue(myName);
      await expect.poll(() => searchPage.resultsCount()).toBeGreaterThan(0);
      const cards = await searchPage.cards();
      const names = await Promise.all(cards.map((card) => card.displayName()));
      const isMe = await Promise.all(cards.map((card) => card.isCurrentUser()));
      const labelled = names.filter((_, i) => isMe[i]);
      expect(names.filter((name) => name === myName), 'cards with my name').toHaveLength(1);
      expect(labelled).toEqual([myName]);
    });
  });

  test("A card shows the colleague's initials, name and job title", { tag: '@regression' }, async ({ searchPage, profilePage }) => {
    const card = await test.step('Pick a listed colleague with a job title', () => searchPage.pickColleague({ withJobTitle: true }));

    const name = await card.displayName();
    const jobTitle = await card.jobTitleText();

    await test.step('The card shows their initials', async () => {
      // Initials of name and surname: the first one is the first letter of the name.
      await expect(card.initials).toHaveText(new RegExp(`^${name[0]}[A-Z]$`, 'i'));
    });

    await test.step('Open their card', () => card.open());

    await test.step('Their profile has the name and job title shown on the card', async () => {
      await expect(profilePage.name).toHaveText(name);
      await expect(profilePage.fieldValue('Job title')).toHaveText(jobTitle);
    });
  });
});
