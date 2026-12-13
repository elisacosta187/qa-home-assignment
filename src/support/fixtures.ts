import { test as base } from '@playwright/test';
import { SearchColleaguesPage } from '../pages/SearchColleaguesPage';
import { ColleagueProfilePage } from '../pages/ColleagueProfilePage';
import { ColleaguesApi } from '../api/ColleaguesApi';

type Fixtures = {
  searchPage: SearchColleaguesPage;
  profilePage: ColleagueProfilePage;
  colleaguesApi: ColleaguesApi;
};

/** Playwright test with the page objects and the API client (logged-in session) ready to use. */
export const test = base.extend<Fixtures>({
  searchPage: async ({ page }, use) => use(new SearchColleaguesPage(page)),
  profilePage: async ({ page }, use) => use(new ColleagueProfilePage(page)),
  colleaguesApi: async ({ request }, use) => use(new ColleaguesApi(request)),
});

export { expect } from '@playwright/test';
