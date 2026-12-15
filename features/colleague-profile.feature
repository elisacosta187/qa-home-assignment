@profile
Feature: Recognise a colleague and open their public profile
  As an employee
  I want to recognise colleagues in the list and open their public profile
  So that I can check I found the right person

  # Out of scope (as agreed in the assignment): "Send message", editing a profile.

  Background:
    Given I am logged in as an employee
    And I open the colleagues search from the sidebar

  @smoke
  Scenario: Open a colleague's public profile from the results
    Given a colleague is listed
    When I open their card
    Then I see their public profile with their name
    # Only the information every profile has. The story also expects the manager, shown only on some
    # profiles (see the README).
    And the profile shows the shared information:
      | Organizational unit |
      | Job title           |
      | Seniority level     |
      | Geography           |

  @regression
  Scenario: I recognise myself in the results
    Given I know my name from my profile
    When I search for my own name
    Then my card is labelled "You"
    And no other colleague is labelled "You"

  @regression
  Scenario: A card shows the colleague's initials, name and job title
    Given a colleague with a job title is listed
    And their card shows their initials
    When I open their card
    Then their profile has the name and job title shown on the card

  @manual @regression
  Scenario: A profile with missing information is still readable
    # Today the manager is left out of the profile when missing. To be confirmed with the PO:
    # should the profile say that it is not available?
    Given a colleague without a manager is in the company
    When I open their public profile
    Then the profile shows that the manager is not available
    And the rest of the shared information is shown

  @manual @regression
  Scenario: A public profile shows only shared information
    # Needs the list of private fields from the PO / HR (e.g. salary, personal contacts).
    # Some profiles show the date of birth, which the story does not list as shared information.
    When I open a colleague's public profile
    Then I see only the shared information
    And no private information is shown
    And I cannot edit the profile

  @manual
  Scenario: Going back from a profile keeps my search
    # Open question for the PO: expected but not stated in the story.
    Given I have filtered by a seniority and moved to the second page
    When I open a colleague's profile and go back
    Then I see the same search results on the same page
