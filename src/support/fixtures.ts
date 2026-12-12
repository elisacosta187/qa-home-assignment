import { test as base, createBdd } from 'playwright-bdd';
import { SearchColleaguesPage } from '../pages/SearchColleaguesPage';
import { ColleagueProfilePage } from '../pages/ColleagueProfilePage';
import { ScenarioContext } from './ScenarioContext';

type Fixtures = {
  searchPage: SearchColleaguesPage;
  profilePage: ColleagueProfilePage;
  ctx: ScenarioContext;
};

export const test = base.extend<Fixtures>({
  searchPage: async ({ page }, use) => use(new SearchColleaguesPage(page)),
  profilePage: async ({ page }, use) => use(new ColleagueProfilePage(page)),
  ctx: async ({}, use) => use(new ScenarioContext()),
});

export const { Given, When, Then } = createBdd(test);
