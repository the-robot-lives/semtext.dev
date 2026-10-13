/*
 * Build the run report: report-manifest.json + web/data/elements.json
 * -> reports/<run>/run-report.sem.html.
 *
 * The report is itself a sem-enhanced-document (same authoring shape as
 * the spec pages under public/spec/schema/*.sem.html): vocabulary CSS +
 * theme are copied next to it under artifacts/assets/ and linked
 * relatively, every image is a relative path into artifacts/screenshots/,
 * the run summary is a sem-facts block, and every element gets its own
 * sem-section with a heading, a link to its /reference/<tag>/ page and
 * the captured screenshot.
 *
 * Also validates the run before the runner exits: the report exists, every
 * referenced image resolves to a non-empty file, and every element in
 * elements.json has a section.
 */
import { promises as fs } from "node:fs";
import path from "node:path";

const esc = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

async function existsNonEmpty(p) {
  try {
    return (await fs.stat(p)).size > 0;
  } catch {
    return false;
  }
}

/** Find a captured screenshot; return its path relative to the report. */
async function resolveShot(shotsRoot, reportDir, rel) {
  const direct = path.join(shotsRoot, rel);
  if (await existsNonEmpty(direct)) return path.relative(reportDir, direct);
  const base = path.basename(rel);
  let found = null;
  async function walk(dir) {
    if (found) return;
    let entries;
    try {
      entries = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) await walk(p);
      else if (e.name === base && (await existsNonEmpty(p))) {
        found = p;
        return;
      }
    }
  }
  await walk(shotsRoot);
  return found ? path.relative(reportDir, found) : null;
}

export async function buildReport({ runDir, elementsJson, manifestPath, meta }) {
  const index = JSON.parse(await fs.readFile(elementsJson, "utf8"));
  const tags = index.tags;
  const shotsRoot = path.join(runDir, "artifacts", "screenshots");
  const reportDir = runDir;

  let manifest = [];
  try {
    manifest = JSON.parse(await fs.readFile(manifestPath, "utf8"));
  } catch {
    /* a dead run may leave no manifest at all */
  }
  const byName = new Map(manifest.map((m) => [m.name, m]));

  const missingShots = [];
  const shotFor = async (rel) => {
    const resolved = await resolveShot(shotsRoot, reportDir, rel);
    if (!resolved) missingShots.push(rel);
    return resolved;
  };

  // Vocabulary CSS + theme, copied so the report renders standalone.
  // The export keeps the layers under semtext/themes/: _vocabulary.css
  // (structure, no tokens) and minimal-tech-light.css (tokens only).
  const assetsDir = path.join(runDir, "artifacts", "assets");
  await fs.mkdir(assetsDir, { recursive: true });
  await fs.mkdir(shotsRoot, { recursive: true });
  const copyAsset = async (srcRel, destName) => {
    const src = path.join(meta.outDir, srcRel);
    if (await existsNonEmpty(src)) {
      await fs.copyFile(src, path.join(assetsDir, destName));
      return destName;
    }
    return null;
  };
  const vocabCopied = await copyAsset(
    "semtext/themes/_vocabulary.css",
    "semtext.css"
  );
  const themeCopied = await copyAsset(
    "semtext/themes/minimal-tech-light.css",
    "semtext-theme-minimal-tech-light.css"
  );

  const landingDesktop = await shotFor("landing-desktop.png");
  const landingMobile = await shotFor("landing-mobile.png");

  // One section per element, in elements.json order.
  const sections = [];
  for (const tag of tags) {
    const name = tag.name;
    const m = byName.get(name);
    const shot = m ? await shotFor(m.file) : null;
    sections.push(`  <sem-section id="element-${esc(name)}">
    <h2><code>&lt;${esc(name)}&gt;</code></h2>
    <p><a href="/reference/${esc(name)}/">Reference page for &lt;${esc(name)}&gt;</a>${tag.summary ? ` — ${esc(tag.summary)}` : ""}</p>
${
  shot
    ? `    <figure>\n      <img src="${esc(shot)}" alt="Captured example of the ${esc(name)} element" loading="lazy" />\n      <figcaption>Rendered example of &lt;${esc(name)}&gt; from /reference/${esc(name)}/</figcaption>\n    </figure>`
    : `    <sem-note variant="warning">Screenshot missing for this element — the capture run did not record one.</sem-note>`
}
  </sem-section>`);
  }

  const elementFailures = tags.filter((t) => !byName.get(t.name)?.ok).length;
  const landingFailures = [landingDesktop, landingMobile].filter((s) => !s).length;
  const failures = elementFailures + landingFailures;

  const fact = (statement, conclusion) =>
    `    <sem-fact>\n      <statement>${esc(statement)}</statement>\n${
      conclusion ? `      <conclusion>${esc(conclusion)}</conclusion>\n` : ""
    }    </sem-fact>`;

  const report = `<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" lang="en" data-sem-theme="minimal-tech-light">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>SemText site run report — ${esc(meta.runId)}</title>
  <link rel="stylesheet" href="artifacts/assets/semtext.css" />
  <link rel="stylesheet" href="artifacts/assets/${esc(themeCopied ?? "semtext-theme-minimal-tech-light.css")}" />
</head>
<body>
<sem-enhanced-document role="main">

  <h1 id="title" data-kind="title">SemText site run report — ${esc(meta.runId)}</h1>

  <sem-note variant="info">Generated by <code>npm run report:run</code> from the static export of semtext.dev. The landing page is captured at desktop and mobile width; every element in <code>web/data/elements.json</code> gets a section with its captured example from the reference pages.</sem-note>

  <sem-facts id="run-summary" view-as="list">
${fact(`Run date: ${esc(meta.runDateLocal)}`, `RUN_ID ${esc(meta.runId)} (local time)`)}
${fact(`Branch: ${esc(meta.branch)}`, `commit ${esc(meta.commit)}`)}
${fact(`Elements documented: ${tags.length}`, `list from web/data/elements.json, spec version ${esc(index.specVersion ?? "n/a")}`)}
${fact(`Capture failures: ${failures}`, failures === 0 ? "every planned screenshot landed" : "see sections flagged with a missing-screenshot note")}
  </sem-facts>

  <sem-section id="landing">
    <h2>Landing page</h2>
    <p>Full-page captures of <a href="/">the landing page</a> — desktop width first, then mobile.</p>
${
  landingDesktop
    ? `    <h3>Desktop (${esc(meta.desktopViewport)})</h3>\n    <figure>\n      <img src="${esc(landingDesktop)}" alt="Full-page desktop capture of the landing page" />\n      <figcaption>Landing page, desktop width</figcaption>\n    </figure>`
    : `    <sem-note variant="warning">Desktop landing screenshot missing.</sem-note>`
}
${
  landingMobile
    ? `    <h3>Mobile (390×844)</h3>\n    <figure>\n      <img src="${esc(landingMobile)}" alt="Full-page mobile capture of the landing page" />\n      <figcaption>Landing page, mobile width</figcaption>\n    </figure>`
    : `    <sem-note variant="warning">Mobile landing screenshot missing.</sem-note>`
}
  </sem-section>

${sections.join("\n\n")}

</sem-enhanced-document>
</body>
</html>
`;

  const reportPath = path.join(runDir, "run-report.sem.html");
  await fs.writeFile(reportPath, report);

  return {
    reportPath,
    failures,
    elementFailures,
    missingShots,
    vocabCopied,
    themeCopied,
  };
}

/** Post-write validation: report + images + one section per element. */
export async function validateReport({ reportPath, runDir, elementsJson }) {
  const errors = [];
  const index = JSON.parse(await fs.readFile(elementsJson, "utf8"));

  if (!(await existsNonEmpty(reportPath))) {
    return { ok: false, errors: [`report missing or empty: ${reportPath}`] };
  }
  const html = await fs.readFile(reportPath, "utf8");

  // Every image the report references must exist and be non-empty,
  // relative to the report's own directory.
  const imgs = [...html.matchAll(/<img\s[^>]*src="([^"]+)"/g)].map((m) => m[1]);
  if (imgs.length === 0) errors.push("report contains no <img> elements");
  for (const src of imgs) {
    const abs = path.resolve(path.dirname(reportPath), src);
    if (!(await existsNonEmpty(abs))) errors.push(`image missing/empty: ${src}`);
  }

  // Every element in elements.json must have a section, and the section
  // must carry its screenshot.
  for (const tag of index.tags) {
    const marker = `id="element-${tag.name}"`;
    if (!html.includes(marker)) {
      errors.push(`no section for element <${tag.name}>`);
      continue;
    }
    const start = html.indexOf(marker);
    const nextSection = html.indexOf('<sem-section', start + 1);
    const block = html.slice(start, nextSection === -1 ? html.length : nextSection);
    if (!block.includes('<img')) {
      errors.push(`section for <${tag.name}> has no screenshot`);
    }
  }

  if (!html.includes("<sem-enhanced-document")) {
    errors.push("report is not a sem-enhanced-document");
  }
  if (imgs.length < index.tags.length) {
    errors.push(
      `expected at least one image per element (${index.tags.length}), found ${imgs.length}`
    );
  }

  return { ok: errors.length === 0, errors, imageCount: imgs.length };
}
