---
paths:
  - "src/pages/**/*.ts"
  - "src/components/**/*.ts"
  - "src/support/fixtures.ts"
  - "tests/**/*.ts"
---

# Locators & Page Object Model Rules

## 1. Locator Priority

Use the first strategy that works on the real DOM:

1. **Test id**: `getByTestId('colleague-card')`
2. **Role and accessible name**: `getByRole('button', { name: 'Search', exact: true })`
3. **Label**: `getByLabel('Email')`
4. **Stable domain text**: `getByText('No results', { exact: true })`
5. **CSS / XPath**: last resort, only inside a page object or component, with a comment saying why

**The app has no `data-testid` yet.** They have been requested from the frontend team (see *Punti aperti*
in the README). Until they exist:

- Never invent a test id: use one only after seeing it in the real DOM.
- Use the next strategy in the list. When it depends on the DOM structure, add a comment that asks for
  the test id, e.g. `// Unlabelled badge (ask for a data-testid).`
- When a test id becomes available, replace the old locator. Do not keep both with `.or()`.

Naming to propose to the frontend team: `kebab-case`, area + element, independent of text and language
(`search-submit`, `filter-seniority`, `results-counter`, `colleague-card`).

## 2. Locator Practices

- Verify every locator on the real app before relying on it. Do not guess from the story.
- A locator must match exactly one element, or be an explicit list (`cardLocator`). Do not hide
  ambiguity with `.first()` or `.nth()`: narrow the scope by chaining or with `.filter()`.
- Scope to a container: `this.filtersForm.getByRole(...)` rather than `page.getByRole(...)`.
- Do not use CSS classes, generated ids or the position in the page.

## 3. Page Objects & Components

- One class per page in `src/pages/`, `PascalCase` with the `Page` suffix. Authenticated pages extend
  `BasePage`.
- An element reused across pages, or repeated in a list, is a **component** in `src/components/`. It
  receives its root `Locator` and searches only inside it (see `ColleagueCard`).
- Declare locators as `readonly` fields set in the constructor. Use a method when the locator needs a
  parameter (`filter(label)`).
- Methods are domain actions or readings: `filterBy('Seniority', value)`, `resultsCount()`. Not
  `clickSeniorityDropdown()`.
- Assertions on the expected behaviour stay in the tests. A page object may use `expect` only to wait
  until it is ready (e.g. the heading is visible after `open()`).
- Add only what a test uses: no locators or methods "for later".
- Comments explain what the code cannot show: an odd DOM, a missing label, a workaround.

## 4. Tests

- Get page objects from the fixtures in `src/support/fixtures.ts`, not with `new` in a test. Register
  new page objects there. Exceptions: the login setup and tests that need a session of their own.
- No raw locators in tests: if one is needed, add it to the page object.
- Wrap each phase in a `test.step` that reads like the Gherkin scenario.
- Read test data at runtime, never hard-code names or totals: the environment is shared.

## 5. Waiting

- Use web-first assertions (`await expect(locator).toHaveText(...)`) or `expect.poll` for values.
- Never use `waitForTimeout` or `networkidle`. Do not raise a timeout to hide an unexplained failure:
  read the trace first.
