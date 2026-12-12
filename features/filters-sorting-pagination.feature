@filters
Feature: Narrow and organise the colleagues list
  As an employee
  I want to narrow the list with filters, sort it and browse it page by page
  So that I can find the right person among many colleagues

  Background:
    Given I am logged in as an employee
    And I open the colleagues search from the sidebar

  @regression
  Scenario: The job title filter narrows a text search
    Given a colleague is listed
    And I have searched for part of their name
    When I filter by their job title
    Then every listed colleague has their job title and matches the search
    And the counter shows no more colleagues than before filtering

  @manual @regression
  Scenario: Resetting the filters brings back the unfiltered results
    # Assumption: "Reset filters" clears the filters but keeps the search text.
    Given I have searched for "an"
    And I have filtered by a job title
    When I reset the filters
    Then no filter is applied
    And the counter shows the same number of colleagues as before filtering

  @manual @regression
  Scenario: A filter combination that matches nobody shows no results
    Given I have filtered by a job title
    When I search for the name of a colleague with a different job title
    Then I am told that there are no results

  @manual @regression
  Scenario Outline: Sort the colleagues by name
    # Kept manual until the PO confirms the ordering rule:
    # first name or surname, and how accents and letter case are ordered.
    When I sort the list <order>
    Then the colleagues are listed by name in <direction> order

    Examples:
      | order | direction  |
      | A-Z   | ascending  |
      | Z-A   | descending |

  @manual @regression
  Scenario: Sorting applies to the search results, not just the current page
    Given I have searched for "a"
    And the results span more than one page
    When I sort the list Z-A
    Then the first page starts with the colleague who comes last alphabetically

  @manual @regression
  Scenario: Results are split into pages of 12
    Given more than 12 colleagues match my search
    Then the first page lists 12 colleagues
    And the last page lists at most 12 colleagues
    And no colleague appears on two pages

  @manual @regression
  Scenario: Search, filters and sorting are kept when changing page
    Given I have searched for "a", filtered by a job title and sorted Z-A
    And the results span more than one page
    When I go to the next page
    Then the search, the filter and the sorting are still applied
    And the counter does not change

  @manual
  Scenario: The counter shows all matching colleagues, not only the current page
    # Assumption, to be confirmed with the PO.
    Given more than 12 colleagues match my search
    Then the counter shows more than 12 colleagues
