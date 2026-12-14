# Blocked by: no "Name or role" text field on the page in the test environment, so nothing in
# this feature can be executed, by hand or automatically. The scenarios describe the story as
# written and go back to @smoke / @regression / @manual once the field is available.
# Meanwhile the endpoint behind the page is tested in tests/search-colleagues.api.spec.ts.
@search @blocked
Feature: Search colleagues by name or job title
  As an employee
  I want to search for a colleague by name or job title
  So that I can quickly find the right person

  Background:
    Given I am logged in as an employee
    And I open the colleagues search from the sidebar

  @smoke
  Scenario Outline: Find a colleague by part of their <field>, whatever the letter case
    Given a colleague is listed
    When I search for part of their <field> in <letter case> using the <trigger>
    Then the counter shows at least one colleague
    And every listed colleague matches the search in name or job title
    And the counter is consistent with the colleagues listed

    Examples:
      | field     | letter case | trigger       |
      | name      | lower case  | Search button |
      | job title | upper case  | Enter key     |

  @regression
  Scenario: A search that matches nobody tells me there are no results
    When I search for a name that no colleague has
    Then I am told that there are no results
    And the counter shows 0 colleagues
    And no colleague is listed

  @regression
  Scenario: Text in the middle of a word is matched
    Given a colleague whose surname is "Bianchi" is in the company
    When I search for "anch"
    Then "Bianchi" is among the results

  @regression
  Scenario: Leading and trailing spaces are ignored
    # Assumption: the search trims the text. To be confirmed with the PO.
    When I search for "  bianchi  "
    Then I get the same results as searching for "bianchi"

  @regression
  Scenario: An empty search lists all colleagues
    # Assumption: an empty search is not an error and resets the list.
    Given I have searched for "bianchi"
    When I clear the search text and search again
    Then the counter shows the same number of colleagues as when I opened the page

  @regression
  Scenario Outline: Names with accents or special characters can be found
    # Open question for the PO: should "Nicolo" also find "Nicolò"?
    Given a colleague named "<name>" is in the company
    When I search for "<search>"
    Then "<name>" is among the results

    Examples:
      | name           | search   |
      | Nicolò Ferri   | nicolò   |
      | Anna D'Amico   | d'amico  |
      | Jean-Luc Moret | jean-luc |

  Scenario: Search text that looks like code is treated as plain text
    When I search for "<script>alert(1)</script>"
    Then I am told that there are no results
    And nothing is executed on the page
