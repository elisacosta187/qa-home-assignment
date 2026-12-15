import { Locator, Page } from '@playwright/test';

export type SidebarItem = 'Search colleagues' | 'My profile';

/**
 * Side navigation, present on every authenticated page.
 * It is a component, not a page: page objects compose it through BasePage.
 */
export class Sidebar {
  readonly root: Locator;

  constructor(page: Page) {
    // The pagination is a navigation too: only the sidebar is inside the complementary landmark.
    this.root = page.getByRole('complementary').getByRole('navigation');
  }

  item(name: SidebarItem): Locator {
    return this.root.getByRole('link', { name, exact: true });
  }

  async open(name: SidebarItem): Promise<void> {
    await this.item(name).click();
  }
}
