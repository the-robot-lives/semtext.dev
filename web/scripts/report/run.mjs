#!/usr/bin/env node
/*
 * report:run — build the static export, serve it on a free port, capture
 * screenshots (playwright-core + system Chrome; see capture.mjs for why
 * not Cypress here), write the run report as a sem-enhanced-document,
 * validate the output, stop the server.
 *
 *   RUN_ID=2026-10-13T14-05-09 npm run report:run   # custom run id
 *   npm run report:run                              # local timestamp
 *
 * Output (gitignored): web/reports/<RUN_ID>/
 *   run-report.sem.html
 *   artifacts/screenshots/{landing-*.png,elements/<tag>.png}
 *   artifacts/assets/{semtext.css,theme css}
 *   report-manifest.json
 */
import { spawnSync } from "node:child_process";
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { startStaticServer } from "./serve.mjs";
import { capture } from "./capture.mjs";
import { buildReport, validateReport } from "./build-report.mjs";

const webRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const outDir = path.join(webRoot, "out");
const elementsJson = path.join(webRoot, "data", "elements.json");

const step = (msg) => console.log(`\n== ${msg}`);

function defaultRunId() {
  // Local time, filesystem-safe: 2026-10-13T14-05-09
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}-${p(d.getMinutes())}-${p(d.getSeconds())}`;
}

function git(args) {
  const r = spawnSync("git", args, { cwd: webRoot, encoding: "utf8" });
  return r.status === 0 ? r.stdout.trim() : "unknown";
}

async function main() {
  const runId = process.env.RUN_ID || defaultRunId();
  if (!/^[A-Za-z0-9._-]+$/.test(runId)) {
    throw new Error(`RUN_ID must be filesystem-safe, got: ${runId}`);
  }
  const runDir = path.join(webRoot, "reports", runId);
  await fs.mkdir(path.join(runDir, "artifacts", "screenshots"), { recursive: true });

  console.log(`run id: ${runId}\nrun dir: ${runDir}`);

  step("build (next build -> out/)");
  const build = spawnSync("npx", ["next", "build"], {
    cwd: webRoot,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (build.status !== 0) {
    throw new Error(`next build failed with exit code ${build.status}`);
  }

  let server = null;
  try {
    step("serve export on a free port");
    server = await startStaticServer(outDir);
    console.log(`serving ${outDir} at ${server.url}`);

    // Preflight: the runner's own process must be able to reach the
    // server before any browser tries — distinguishes a dead/blocked
    // server from a blocked browser.
    const health = await fetch(`${server.url}/`).then(
      (r) => `status ${r.status}`,
      (e) => `FAILED: ${e.message}`
    );
    console.log(`preflight from runner process: ${health}`);
    if (health !== "status 200") {
      throw new Error(`server unreachable from runner: ${health}`);
    }

    step("capture screenshots (playwright-core + system Chrome)");
    // In-process: one Node process owns the server and the browser, so
    // reachability is uniform (no child-process network surprises).
    const manifest = await capture({ baseUrl: server.url, runDir, runId });
    const failed = manifest.filter((m) => !m.ok);
    if (failed.length > 0) {
      console.warn(
        `\nwarning: ${failed.length} capture(s) failed (${failed
          .map((f) => f.name)
          .join(", ")}) — building the report from whatever landed`
      );
    }

    step("write run report");
    const meta = {
      runId,
      runDateLocal: new Date().toString(),
      branch: git(["rev-parse", "--abbrev-ref", "HEAD"]),
      commit: git(["rev-parse", "HEAD"]),
      desktopViewport: "1280×800",
      outDir,
    };
    const built = await buildReport({
      runDir,
      elementsJson,
      manifestPath: path.join(runDir, "report-manifest.json"),
      meta,
    });
    console.log(`report written: ${built.reportPath}`);

    step("validate output");
    const check = await validateReport({
      reportPath: built.reportPath,
      runDir,
      elementsJson,
    });
    if (!check.ok) {
      for (const e of check.errors) console.error(`  INVALID: ${e}`);
      throw new Error(`run report failed validation (${check.errors.length} problem(s))`);
    }
    console.log(
      `valid: ${check.imageCount} images, one section per element, all files non-empty`
    );
    if (built.failures > 0) {
      console.warn(`note: ${built.failures} capture failure(s) recorded in the report`);
    }
    console.log(`\ndone: ${built.reportPath}`);
  } finally {
    if (server) await server.close();
  }
}

main().catch((err) => {
  console.error(`\nreport:run FAILED: ${err?.message ?? err}`);
  process.exit(1);
});
