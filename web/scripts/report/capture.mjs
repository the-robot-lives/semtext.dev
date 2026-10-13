/*
 * Screenshot capture for the run report, via playwright-core driving the
 * system Chrome (no browser download).
 *
 * Why not the Cypress suite for this step: Cypress 15's internal proxy
 * hangs the page-load wait for ANY page that loads external subresources
 * on this machine (verified against a 40-byte page with a single 200
 * stylesheet — load never fires), so cy.visit cannot complete against the
 * real export here. cypress/e2e/report-gen.feature remains in the suite
 * as the equivalent capture route for environments where the proxy
 * behaves, with the same manifest and file names as this script.
 *
 * Writes, under the run dir:
 *   artifacts/screenshots/landing-desktop.png / landing-mobile.png
 *   artifacts/screenshots/elements/<tag>.png
 *   report-manifest.json  (progressively, so a dead run still reports)
 *
 * Waits on `load` (not `networkidle`): the landing page keeps sockets
 * busy past quiescence, so networkidle never settles and every goto
 * would time out.
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const CHROME =
  process.env.REPORT_CHROME_PATH ??
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

function defaultRunId() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`;
}

export async function capture({ baseUrl, runDir, runId }) {
  baseUrl = String(baseUrl).replace(/\/$/, "");
  if (!baseUrl) throw new Error("baseUrl required");
  if (!runDir) throw new Error("runDir required");

  const webRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
  const shotsDir = path.join(runDir, "artifacts", "screenshots");
  const elementsDir = path.join(shotsDir, "elements");
  await fs.mkdir(elementsDir, { recursive: true });

  // Preflight from the capture process itself: if Node can fetch but the
  // browser cannot, the block is browser-network specific (sandbox).
  const pre = await fetch(`${baseUrl}/`).then(
    (r) => `status ${r.status}`,
    (e) => `FAILED: ${e.message}`
  );
  console.log(`preflight from capture process: ${pre}`);
  if (pre !== "status 200") {
    throw new Error(`server unreachable from capture process: ${pre}`);
  }

  const index = JSON.parse(
    await fs.readFile(path.join(webRoot, "data", "elements.json"), "utf8")
  );
  const manifestPath = path.join(runDir, "report-manifest.json");
  /** @type {Array<{name:string,href:string,file:string,ok:boolean,consoleErrors?:string[]}>} */
  const manifest = [];
  const writeManifest = () =>
    fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2));

  const browser = await chromium.launch({
    executablePath: CHROME,
    headless: true,
  });

  const trackConsole = (page) => {
    const errors = [];
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 300));
    });
    page.on("pageerror", (e) => errors.push(`pageerror: ${String(e).slice(0, 300)}`));
    return errors;
  };

  try {
    // -- Landing page: desktop full page, then mobile full page ---------
    for (const [name, viewport] of [
      ["landing-desktop", { width: 1280, height: 800 }],
      ["landing-mobile", { width: 390, height: 844 }],
    ]) {
      const context = await browser.newContext({ viewport });
      const page = await context.newPage();
      const consoleErrors = trackConsole(page);
      try {
        await page.goto(`${baseUrl}/`, { waitUntil: "load", timeout: 45000 });
        await page.waitForSelector("h1", { timeout: 10000 });
        await page.waitForTimeout(800); // hydration settle before the stitch
        await page.screenshot({
          path: path.join(shotsDir, `${name}.png`),
          fullPage: true,
        });
        manifest.push({ name, href: "/", file: `${name}.png`, ok: true, consoleErrors });
      } catch (err) {
        manifest.push({
          name,
          href: "/",
          file: `${name}.png`,
          ok: false,
          error: String(err).slice(0, 300),
          consoleErrors,
        });
        console.error(`capture failed: ${name}: ${err}`);
      }
      await writeManifest();
      await context.close();
    }

    // -- One screenshot per element on /reference/<tag>/ ----------------
    for (const tag of index.tags) {
      const name = tag.name;
      const href = `/reference/${name}/`;
      const file = `elements/${name}.png`;
      const context = await browser.newContext({
        viewport: { width: 1280, height: 800 },
      });
      const page = await context.newPage();
      const consoleErrors = trackConsole(page);
      try {
        await page.goto(`${baseUrl}${href}`, {
          waitUntil: "load",
          timeout: 45000,
        });
        // Renderable elements hydrate a Source/Render toggle; the themed
        // pane stays hidden until Render flips it. The pane lives in
        // ExampleViewer's per-tag figure — except sem-md, whose page shows
        // a combined rendered+authored figure straight away (clicking its
        // toggle would only churn the pane while its lazy chunk loads) —
        // and anything without either falls back to its authored viewer.
        const standardPane = page.locator(`figure.code-window[aria-label="${name} rendered"]`).first();
        const combined = page.locator('figure[aria-label="The sem-md example: rendered and authored"]').first();
        const authored = page.locator(`figure[aria-label="Authored ${name} example"]`).first();

        const needsClick =
          (await standardPane.count()) > 0 && !(await standardPane.isVisible());
        if (needsClick) {
          await page
            .locator('.code-chrome button', { hasText: "Render" })
            .first()
            .click();
        }

        const candidates = [
          [standardPane, `figure.code-window[aria-label="${name} rendered"]`],
          [combined, 'figure[aria-label="The sem-md example: rendered and authored"]'],
          [authored, `figure[aria-label="Authored ${name} example"]`],
        ];
        let shot = null;
        let shotNote;
        for (const [loc, sel] of candidates) {
          if ((await loc.count()) === 0) continue;
          try {
            await loc.waitFor({ state: "visible", timeout: 8000 });
            // wirePane re-checks at 150/500/1200ms — let the last pass land.
            await page.waitForTimeout(1500);
            shot = loc;
            shotNote = sel;
            break;
          } catch {
            /* try the next container */
          }
        }
        if (!shot) throw new Error("no renderable container became visible");
        await shot.screenshot({ path: path.join(elementsDir, `${name}.png`) });
        manifest.push({
          name,
          href,
          file,
          ok: true,
          container: shotNote,
          consoleErrors,
        });
      } catch (err) {
        manifest.push({
          name,
          href,
          file,
          ok: false,
          error: String(err).slice(0, 300),
          consoleErrors,
        });
        console.error(`capture failed: ${name}: ${err}`);
      }
      await writeManifest();
      await context.close();
    }
  } finally {
    await browser.close();
  }

  const failed = manifest.filter((m) => !m.ok);
  console.log(
    `capture: ${manifest.length - failed.length}/${manifest.length} shots ok` +
      (failed.length ? ` (${failed.map((f) => f.name).join(", ")} failed)` : "")
  );
  return manifest;
}


// CLI: BASE_URL=... REPORT_RUN_DIR=... [RUN_ID=...] node scripts/report/capture.mjs
if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const baseUrl = process.env.BASE_URL;
  const runDir = process.env.REPORT_RUN_DIR;
  if (!baseUrl || !runDir) {
    console.error("usage: BASE_URL=<url> REPORT_RUN_DIR=<dir> node scripts/report/capture.mjs");
    process.exit(1);
  }
  capture({ baseUrl, runDir, runId: process.env.RUN_ID })
    .then((m) => {
      const failed = m.filter((e) => !e.ok).length;
      process.exitCode = failed > 0 ? 2 : 0;
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
