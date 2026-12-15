---
paths:
  - "**/*.feature"
---

# Gherkin Scenario Rules

Apply these rules when writing or editing `.feature` files, when the user provides a User Story
("As a... I want... So that...") and when they ask for BDD scenarios.

## 1. File Location & Naming

- Target directory: `features/`.
- Search `features/` first for an existing `.feature` file covering the same domain or feature.
- **If a matching file exists:** append the new scenarios without duplicating existing ones or
  breaking the `Background:` block. Reuse the wording of existing steps where the meaning is the same.
- **If no matching file exists:** create a `kebab-case` file named after the core feature
  (e.g. `features/search-colleagues.feature`).

## 2. Gherkin Best Practices

- **Declarative style:** describe *what* the user does and observes, in business language. Never write
  imperative UI steps.
  - Bad: `When I click on the "Seniority" dropdown and I click "Search"`
  - Good: `When I filter by that seniority`
- **Persona & perspective:** write steps in first person ("I"), matching the User Story role. If an
  existing file consistently uses third person, follow that file.
- **Structure:**
  - Start new files with `Feature:` followed by the User Story.
  - Use `Background:` only for preconditions shared by *every* scenario in the file.
  - Keep each `Scenario:` on a single behaviour, ideally 3-7 steps.
  - Use a single `When` action per scenario. Put what happened before it in `Given`.
  - `Then` describes something the user can observe, never internal state.
  - Use `Scenario Outline:` + `Examples:` for data variations (e.g. search by name vs. job title)
    instead of copying scenarios.
- **Test data:** the test environment is shared and its data changes. In scenarios to automate, do not
  hard-code names or totals: write `Given a colleague is listed`, not `Given "Maria Rossi" is listed`.
- **Open questions:** do not invent rules the story does not state. Add a comment such as
  `# Assumption: ... To be confirmed with the PO.`
- **Coverage:** always consider:
  1. Happy path (core flow)
  2. Filter/search combinations (`Scenario Outline`)
  3. Edge cases & empty states (no results, partial match, clearing filters)
  4. Navigation/outcome (e.g. opening the colleague's public profile)

## 3. Mandatory Tagging Strategy

Every `Scenario` or `Scenario Outline` needs at least one of these tags, its own or inherited from the
`Feature:`.

| Tag | When to use it |
|---|---|
| `@smoke` | The few core scenarios that CI runs on every push (today 5: see *CI* in the README). Add one only if it is as essential as those |
| `@regression` | Everything else to check at every release: edge cases, combinations, empty states. CI runs it on demand |
| `@manual` | Cannot be automated yet, or needs a visual/manual check. Say why in a comment |
| `@blocked` | Cannot be executed: missing dependency, incomplete API or open bug |

- `@smoke` and `@regression` are alternatives. `@manual` and `@blocked` can be added to either.
- Above every `@blocked` tag, add a comment with the reason: `# Blocked by: <reason>`.
- Tag each `Feature:` with its functional area (e.g. `@search`, `@filters`, `@profile`).

## 4. Link with the Automated Tests

- `.feature` files are documentation: no Gherkin runner executes them.
- A scenario without `@manual` or `@blocked` must have a Playwright test in `tests/` with the same title
  and the same tag. When one changes, update the other.
- If a new scenario has no test yet, tag it `@manual` until the test exists, and tell the user.
