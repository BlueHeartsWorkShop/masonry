Feature: Masonry core behaviour

  Scenario: Packing items into columns
    Given item heights 100, 50, 10 and 40 in two columns with a 10px row gap
    When the masonry offsets are computed
    Then only the fourth item is pulled up by 50px

  Scenario: Keeping the scroll anchor in place
    Given a scrolled container with a card crossing its top edge
    When content above the card grows by 20px
    Then the container scrolls by 20px
    And the card keeps its position in the viewport

  Scenario: Resolving the native masonry mode
    Given a browser that supports CSS Grid Lanes
    When the modes auto, force and off are resolved
    Then auto and force use native layout while off does not
    And every mode uses JavaScript when support is missing

  Scenario: Sharing the lazy image observer
    Given two images observed with the same options
    Then a single IntersectionObserver watches both
    When the first image enters the viewport
    Then only the first callback runs and the observer stays connected
    When the second image is released
    Then the observer is disconnected

  Scenario: Virtualizing a large masonry list
    Given 100 items of height 100px in two columns with a 10px row gap
    When the virtual window is sliced for a viewport from 550px to 880px with 0px overscan
    Then only items intersecting the viewport are returned in source order
    And the total height matches the full packed layout

  Scenario: Updating measured heights in the virtual controller
    Given a virtual controller with estimated height 200px for 4 items
    When item "a" is measured at 120px
    Then the controller recomputes the layout using 120px for "a"
    And measurements within 0.5px are ignored as noise
