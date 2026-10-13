/// <reference types="cypress" />

import { Then } from "@badeball/cypress-cucumber-preprocessor";
import elementsIndex from "../../data/elements.json";

/*
 * Capture steps for the run report. This spec is the Cypress route for
 * the capture that `npm run report:run` performs by default with
 * playwright-core (web/scripts/report/capture.mjs) — both write the same
 * manifest and file names, so the report builder consumes either. On this
 * machine Cypress 15's internal proxy never completes a page load for any
 * page that loads external subresources (verified against a 40-byte page
 * with a single 200 stylesheet), so the Playwright route is the one
 * report:run drives; keep this spec in step if the capture contract
 * changes.
 *
 * Every screenshot is written under the run's screenshots folder
 * (REPORT_RUN_DIR env -> <run>/artifacts/screenshots/), with
 * deterministic names so the report builder can find them again:
 *
 *   landing-desktop.png / landing-mobile.png
 *   elements/<tag>.png
 *
 * A per-element manifest line is written after each capture so a run
 * that dies partway still reports what landed and what did not.
 *
 * When REPORT_RUN_DIR is not set (a plain `cypress run` of the whole
 * suite) the captures fall back to the default screenshots folder under
 * a report-gen/ subdirectory — the suite stays green, the files are
 * throwaway.
 */

type TagEntry = { name: string; summary?: string };

const INDEX = elementsIndex as {
  tags: TagEntry[];
  specVersion?: string;
  tagCount?: number;
};

const TAGS: TagEntry[] = INDEX.tags;
const FALLBACK = "report-gen";

function runDir(): string {
  return (Cypress.env("REPORT_RUN_DIR") as string | undefined) ?? "";
}

/** Absolute screenshots folder for this run (set via --config override). */
function shotsDir(): string {
  return Cypress.config("screenshotsFolder") as unknown as string;
}

function manifestPath(): string {
  const dir = runDir();
  return dir
    ? `${dir}/report-manifest.json`
    : `${shotsDir()}/${FALLBACK}/report-manifest.json`;
}

type ManifestEntry = {
  name: string;
  href: string;
  file: string;
  ok: boolean;
  error?: string;
};

// Module state, rewritten whole after every capture — no read-modify-write
// races, and a run that dies partway still leaves the entries that landed.
const manifest: ManifestEntry[] = [];

function recordManifest(entry: ManifestEntry) {
  manifest.push(entry);
  cy.writeFile(manifestPath(), JSON.stringify(manifest, null, 2));
}

function shotPath(relative: string): string {
  const dir = runDir();
  // cy.screenshot paths are relative to the screenshots folder, which the
  // orchestrator points at <run>/artifacts/screenshots already.
  return dir ? relative : `${FALLBACK}/${relative}`;
}

Then("the report captures the landing page at desktop and mobile width", () => {
  const widths: Array<[string, number, number]> = [
    ["landing-desktop", Cypress.config("viewportWidth") as number, Cypress.config("viewportHeight") as number],
    ["landing-mobile", 390, 844],
  ];

  cy.wrap(widths, { log: false }).each((entry: [string, number, number]) => {
    const [name, w, h] = entry;
    cy.viewport(w, h);
    cy.visit("/");
    cy.get("h1").should("be.visible");
    // Let hydration and the hero settle before the stitch.
    cy.wait(800);
    cy.screenshot(shotPath(`${name}`), { capture: "fullPage", overwrite: true });
    recordManifest({ name, href: "/", file: `${name}.png`, ok: true });
  });
});

Then("the report captures every reference element's rendered example", () => {
  cy.viewport(1280, 800);
  cy.wrap(TAGS, { log: false }).each((tag: TagEntry) => {
    const name = tag.name;
    const href = `/reference/${name}/`;
    const file = `elements/${name}.png`;

    cy.visit(href);
    cy.get("h1", { timeout: 15000 }).should("exist");

    // Renderable elements hydrate a Source/Render toggle; the themed pane
    // stays hidden until Render flips it. The pane lives in ExampleViewer's
    // per-tag figure — except sem-md, whose page shows a combined
    // rendered+authored figure straight away (clicking its toggle would
    // only churn the pane while its lazy chunk loads) — and anything
    // without either falls back to its authored-example viewer.
    cy.document().then((doc) => {
      const standardSel = `figure.code-window[aria-label="${name} rendered"]`;
      const candidates = [
        standardSel,
        'figure[aria-label="The sem-md example: rendered and authored"]',
        `figure[aria-label="Authored ${name} example"]`,
      ];
      const visible = (sel: string) => {
        const el = doc.querySelector(sel);
        return Boolean(el && el.getBoundingClientRect().height > 0);
      };
      const standardHidden = Boolean(
        doc.querySelector(standardSel) && !visible(standardSel)
      );
      if (standardHidden) {
        cy.contains(".code-chrome button", "Render").click();
        // wirePane re-checks at 150/500/1200ms — let the last pass land.
        cy.wait(1500);
      }
      // Wait candidates in order — the themed pane gets up to ~6s to
      // appear (its chunk hydrates after the click), present-but-hidden
      // candidates time out into the next, absent ones skip instantly.
      // A single find-visible pass would grab the authored figure while
      // it is still mid-fade-out after the Render click and then shoot a
      // collapsed element.
      const shoot = (sel: string): void => {
        // Viewport capture: never reads the element rect, so a mid-swap
        // collapse cannot abort the shot.
        cy.get(sel)
          .first()
          .scrollIntoView()
          .should(($el) =>
            expect(
              $el[0].getBoundingClientRect().height,
              `${sel} rect height`
            ).to.be.greaterThan(0)
          )
          .screenshot(shotPath(file.replace(".png", "")), {
            overwrite: true,
            capture: "viewport",
          });
      };
      const tryCandidates = (idx: number, attemptsLeft: number): void => {
        if (idx >= candidates.length) {
          throw new Error(`no visible example container for <${name}>`);
        }
        const sel = candidates[idx];
        if (!doc.querySelector(sel)) {
          tryCandidates(idx + 1, 6);
          return;
        }
        if (visible(sel)) {
          shoot(sel);
          return;
        }
        if (attemptsLeft <= 0) {
          tryCandidates(idx + 1, 6);
          return;
        }
        cy.wait(1000).then(() => tryCandidates(idx, attemptsLeft - 1));
      };
      tryCandidates(0, 6);
    });
    recordManifest({ name, href, file, ok: true });
  });
});
