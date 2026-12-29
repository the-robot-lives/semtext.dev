/**
 * scripts/build.mjs — four artifacts, one command.
 *
 * `vite build` with `build.lib.formats: ['iife']` supports exactly one entry,
 * and this package ships four independent classic scripts:
 *
 *   dist/semtext.js           the ONE runtime bundle (global SemText): Lit 3
 *                             components + the vanilla core, prose-reading and
 *                             sem-md behaviours folded in (0.9.0 one-bundle
 *                             contract — the standalone fallback tier is
 *                             retired)
 *   dist/semtext-reading.js   prose-reading behaviours     (global SemTextReading)
 *   dist/semtext-extract.js   record extraction            (global SemTextExtract)
 *   dist/semtext-md.js        sem-md Markdown renderer     (global SemTextMd)
 *
 * The three companions still ship standalone for documents that want the
 * reading/extraction/markdown layer without the Lit upgrade (file:// readers,
 * agent pipelines); each is idempotent on DOM state, so a page may inline the
 * one bundle, a companion, or both.
 *
 * Each target declares a size budget; the build prints measured size against
 * it and fails only if `--strict-budget` is passed, so a budget overrun is
 * always visible but never silently blocks local work. The budget table is
 * recorded in ROADMAP.md ("R — Reading experience"); change both together.
 */

import { build } from 'vite';
import { existsSync, rmSync, statSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const strict = process.argv.includes('--strict-budget');

/** budgetKb is measured against the minified (not gzipped) artifact. */
const targets = [
  // semtext.js carries the file-safe element set too (SEMTEX-085 item 6):
  // the single-file page form must register sem-open-question(s) and
  // sem-view-menu with no chunk fetch (file:// blocks module import +
  // fetch), so the entry is a wrapper that adds the vendored SDK element
  // modules to the spec core. src/index.ts (npm surface) stays unchanged.
  // Budget 72 → 76 KB (2026-12-30, PR #266): measured 73.8 raw with the
  // file-safe element set appended (was 62.7).
  { name: 'semtext.js',          entry: 'scripts/entries/semtext-single-file.ts', global: 'SemText',         budgetKb: 76, required: true },
  // 13 → 14 KB (2026-09-22, tag form canonical, measured 13.0): every core
  // handler selects both authoring forms (`:is(sem-x, .sem-x)`), the
  // bare→data-* attribute mirror, the tag-form note body wrap. Recorded in
  // ROADMAP "Tag-form canonical decisions".
  { name: 'semtext-reading.js',  entry: 'src/reading/index.ts',  global: 'SemTextReading',  budgetKb: 19.5, required: true },
  { name: 'semtext-extract.js',  entry: 'src/extract/index.ts',  global: 'SemTextExtract',  budgetKb: 12, required: false },
  { name: 'semtext-md.js',       entry: 'src/md/index.ts',       global: 'SemTextMd',       budgetKb: 8.5,  required: true },
];

rmSync(resolve(root, 'dist'), { recursive: true, force: true });

const results = [];
let overBudget = false;

for (const target of targets) {
  const entry = resolve(root, target.entry);
  if (!existsSync(entry)) {
    if (target.required) {
      console.error(`✗ ${target.name}: entry ${target.entry} is missing — cannot build`);
      process.exit(1);
    }
    console.warn(`• ${target.name}: skipped — entry ${target.entry} does not exist yet`);
    continue;
  }

  await build({
    root,
    configFile: false,
    logLevel: 'warn',
    build: {
      target: 'es2022',
      outDir: 'dist',
      emptyOutDir: false,
      lib: { entry, formats: ['iife'], name: target.global, fileName: () => target.name },
    },
  });

  const file = resolve(root, 'dist', target.name);
  const bytes = statSync(file).size;
  const gzip = gzipSync(readFileSync(file)).length;
  const budget = target.budgetKb * 1024;
  if (bytes > budget) overBudget = true;
  results.push({ name: target.name, bytes, gzip, budget, ok: bytes <= budget });
}

console.log('\n  artifact              size     gzip    budget');
console.log('  ------------------------------------------------');
for (const r of results) {
  const kb = (n) => (n / 1024).toFixed(1).padStart(6) + ' KB';
  console.log(
    `  ${r.name.padEnd(20)}${kb(r.bytes)}${kb(r.gzip)}${kb(r.budget)}  ${r.ok ? '✓' : '✗ OVER'}`,
  );
}
console.log('');

if (overBudget && strict) {
  console.error('✗ size budget exceeded (--strict-budget)');
  process.exit(1);
}
