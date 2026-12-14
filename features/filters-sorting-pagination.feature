@filters
Feature: Narrow and organise the colleagues list
  As an employee
  I want to narrow the list with filters, sort it and browse it page by page
  So that I can find the right person among many colleagues

  Background:
    Given I am logged in as an employee
    And I open the colleagues search from the sidebar

  # The seniority is taken at runtime from a listed colleague, never hard-coded.
  @smoke
  Scenario: Filtering by seniority lists only the colleagues with that seniority
    Given I know the seniority of a listed colleague
    When I filter by that seniority
    Then the counter shows fewer colleagues than before filtering
    And the number of cards matches the counter
    And the listed colleagues have that seniority in their profile

  @regression
  Scenario: A filter that matches nobody tells me there are no results
    When I filter by a seniority that no colleague has
    Then I am told that there are no results
    And the counter shows 0 colleagues
    And no colleague is listed

  @regression
  Scenario: Resetting the filters brings back all the colleagues
    Given I know the seniority of a listed colleague
    And I filter by that seniority
    And the counter shows fewer colleagues than before filtering
    When I reset the filters
    Then no seniority filter is applied
    And the counter shows the same number of colleagues as before filtering

  # Blocked by: no text field and no "Job title" filter in the test environment.
  @blocked @regression
  Scenario: The job title filter narrows a text search
    Given a colleague is listed
    And I have searched for part of their name
    When I filter by their job title
    Then every listed colleague has their job title and matches the search
    And the counter shows no more colleagues than before filtering

  # Blocked by: no text field and no "Job title" filter in the test environment.
  @blocked @regression
  Scenario: Resetting the filters keeps the search text
    # Assumption: "Reset filters" clears the filters but keeps the search text.
    Given I have searched for "an"
    And I have filtered by a job title
    When I reset the filters
    Then no filter is applied
    And the counter shows the same number of colleagues as before filtering

  # Blocked by: no text field and no "Job title" filter in the test environment.
  @blocked @regression
  Scenario: A filter combination that matches nobody shows no results
    Given I have filtered by a job title
    When I search for the name of a colleague with a different job title
    Then I am told that there are no results

  @manual @regression
  Scenario Outline: Sort the colleagues by surname
    # Kept manual for two reasons:
    # - the PO has to confirm the rule. Observed in the app: by surname, ignoring letter case, spaces
    #   and punctuation;
    # - known bug: browsing the sorted list, one colleague is repeated and another is missing.
    When I sort the list <order>
    Then the colleagues are listed by surname in <direction> order

    Examples:
      | order | direction  |
      | A-Z   | ascending  |
      | Z-A   | descending |

  @manual @regression
  Scenario: Sorting applies to the search results, not just the current page
    Given I have filtered by a seniority
    And the results span more than one page
    When I sort the list Z-A
    Then the first page starts with the colleague who comes last alphabetically

  @manual @regression
  Scenario: Results are split into pages of 12
    # Known bug: today the last step fails, see the README.
    Given more than 12 colleagues match my filters
    Then the first page lists 12 colleagues
    And the last page lists at most 12 colleagues
    And no colleague appears on two pages

  @manual @regression
  Scenario: Filters and sorting are kept when changing page
    Given I have filtered by a seniority and sorted Z-A
    And the results span more than one page
    When I go to the next page
    Then the filter and the sorting are still applied
    And the counter does not change

  @manual
  Scenario: The counter shows all matching colleagues, not only the current page
    # Assumption, to be confirmed with the PO.
    Given more than 12 colleagues match my filters
    Then the counter shows more than 12 colleagues
