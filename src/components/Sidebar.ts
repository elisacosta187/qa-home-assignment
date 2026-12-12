import { Locator, Page } from '@playwright/test';

export type SidebarItem = 'Search colleagues';

/**
 * Side navigation, present on every authenticated page.
 * It is a component, not a page: page objects compose it through BasePage.
 */
export class Sidebar {
  readonly root: Locator;

  constructor(page: Page) {
    // Prefer the navigation landmark; data-testid as fallback if the landmark is missing.
    this.root = page.getByRole('navigation').or(page.getByTestId('sidebar')).first();
  }

  item(name: SidebarItem): Locator {
    return this.root
      .getByRole('link', { name, exact: true })
      .or(this.root.getByRole('button', { name, exact: true }))
      .first();
  }

  async open(name: SidebarItem): Promise<void> {
    await this.item(name).click();
  }
}
