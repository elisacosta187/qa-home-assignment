import { test as base } from '@playwright/test';
import { SearchColleaguesPage } from '../pages/SearchColleaguesPage';
import { ColleagueProfilePage } from '../pages/ColleagueProfilePage';

type Fixtures = {
  searchPage: SearchColleaguesPage;
  profilePage: ColleagueProfilePage;
};

/** Playwright test with the page objects ready to use. */
export const test = base.extend<Fixtures>({
  searchPage: async ({ page }, use) => use(new SearchColleaguesPage(page)),
  profilePage: async ({ page }, use) => use(new ColleagueProfilePage(page)),
});

export { expect } from '@playwright/test';
