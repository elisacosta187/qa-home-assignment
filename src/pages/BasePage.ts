import { Page } from '@playwright/test';
import { Sidebar } from '../components/Sidebar';

/** Every authenticated page has the sidebar: it lives here, once. */
export abstract class BasePage {
  readonly sidebar: Sidebar;

  constructor(protected readonly page: Page) {
    this.sidebar = new Sidebar(page);
  }
}
