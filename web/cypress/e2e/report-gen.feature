Feature: Run report capture
  Screenshots for the local run report (npm run report:run): the landing
  page at desktop and mobile width, and the rendered example of every
  element listed in data/elements.json, one shot per /reference/<tag>/
  page. Screenshots land in the run's artifacts/screenshots/ directory
  (passed via the REPORT_RUN_DIR env); without that env they fall back to
  the default cypress screenshots folder so a plain `cypress run` of the
  whole suite still passes.

  Scenario: Landing page screenshots at desktop and mobile width
    When I visit the landing page
    Then the report captures the landing page at desktop and mobile width

  Scenario: Every element gets a rendered screenshot
    When I visit the landing page
    Then the report captures every reference element's rendered example
