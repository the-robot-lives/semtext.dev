/**
 * build-latest — assemble the consolidated v0.6 `latest` bundle.
 *
 * Emits, to the vendored bundle tree (app/backend/priv/static/semtext/):
 *   <out>/semtext.css   vocabulary base + _default + v0.6 additions + ALL
 *                       five themes (each scoped under
 *                       html[data-sem-theme="<slug>"]; default = tokens on
 *                       html:not([data-sem-theme]))
 *   <out>/semtext.js    the vendored runtime (app/backend/priv/static/
 *                       semtext/v0.9.7/semtext.js, COPIED VERBATIM — never
 *                       edited) + runtime/semtext-v06.js (this repo's
 *                       extension layer) + the file-safe element set
 *                       (scripts/entries/file-safe-elements.ts, bundled
 *                       inline — SEMTEX-085 item 6: local file:// pages
 *                       load this bundle by relative path and cannot fetch
 *                       the manifest chunk graph, so sem-open-question(s)
 *                       and sem-view-menu must register synchronously)
 *   <out>/themes/*.css  the per-theme token files (for pinned documents)
 *
 * The vocabulary base is the SYNCED 0.9.6 vocabulary
 * (app/backend/priv/static/semtext/themes/_vocabulary.css, refreshed by
 * sync-bundles), not the stale root themes/ copy — the v0.6 layer
 * (_v06.css + themes + runtime/semtext-v06.js) is authored to layer
 * additively on top of it.
 *
 * Output: app/backend/priv/static/semtext/latest/ (the one vendored tree;
 * the legacy web/public/semtext/ output was retired with web/ 2026-11-11).
 * The rest of the latest/ directory (chunks, lazy, manifests — the
 * sync-bundles.mjs output) is left untouched; re-running sync-bundles.mjs
 * overwrites semtext.css / semtext.js with the plain 0.9.6 sync, so re-run
 * this script after any such sync.
 *
 * Usage: node scripts/build-latest.mjs
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { build } from 'vite';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '..');

const SEMTEXT = 'app/backend/priv/static/semtext';
const VENDORED = resolve(repo, SEMTEXT, 'v0.9.7/semtext.js');
const VERSION_SOURCE = resolve(repo, SEMTEXT, 'VERSION.md');
const OUTS = [
  resolve(repo, SEMTEXT, 'latest'),
];

// [source path, name under <out>/themes/]. The vocabulary base is the
// synced 0.9.6 vocabulary so the layer tracks future sync-bundles
// refreshes; every other part is this repo's v0.6 layer.
const CSS_PARTS = [
  [`${SEMTEXT}/themes/_vocabulary.css`, '_vocabulary.css'],
  ['themes/_default.css', '_default.css'],
  ['themes/_v06.css', '_v06.css'],
  ['themes/minimal-tech-light.css', 'minimal-tech-light.css'],
  ['themes/nocturne-console.css', 'nocturne-console.css'],
  ['themes/organic-warm.css', 'organic-warm.css'],
  ['themes/editorial-settings.css', 'editorial-settings.css'],
  ['themes/newsprint.css', 'newsprint.css'],
];
const THEME_FILES = [
  ...CSS_PARTS,
];

const banner = (title, note) => `/* SemText — ${title}
   Assembled by scripts/build-latest.mjs (spec v0.6). ${note}
   Do not hand-edit: change the sources and rebuild. */
`;

// VERSION.md — the provenance note for the /semtext/ tree is composed by
// scripts/sync-bundles.mjs and committed at app/backend/priv/static/
// semtext/VERSION.md; its "v0.6 assembly" paragraph already documents this
// script's output, so the latest/ mirror carries the note verbatim. The
// file must pre-exist (run sync-bundles first): this script never
// invents sync provenance it did not perform.
function versionMd() {
  if (!existsSync(VERSION_SOURCE)) {
    throw new Error(
      `missing ${VERSION_SOURCE} — run scripts/sync-bundles.mjs first`,
    );
  }
  return readFileSync(VERSION_SOURCE, 'utf8');
}

for (const [src] of CSS_PARTS) {
  if (!readFileSync(resolve(repo, src), 'utf8')) throw new Error(`empty theme part: ${src}`);
}

const css = banner('consolidated stylesheet (latest)',
  '0.9.6 vocabulary base, default theme, v0.6 structural additions, and all five themes.') +
  CSS_PARTS.map(([src]) => readFileSync(resolve(repo, src), 'utf8').trim()).join('\n\n') + '\n';

const vendored = readFileSync(VENDORED, 'utf8');
const extension = readFileSync(resolve(repo, 'runtime/semtext-v06.js'), 'utf8');

// file-safe element set (SEMTEX-085 item 6) — bundled from the vendored
// SDK element sources with the same vite IIFE settings as build.mjs and
// appended after the v0.6 layer. The modules self-register at import
// (SemElement.register is idempotent), so https pages that also load the
// manifest chunk graph never double-define.
async function fileSafeBundle() {
  const entry = resolve(repo, 'scripts/entries/file-safe-elements.ts');
  if (!existsSync(entry)) {
    throw new Error('missing scripts/entries/file-safe-elements.ts');
  }
  const outDir = resolve(repo, 'dist/.file-safe');
  await build({
    root: repo,
    configFile: false,
    logLevel: 'warn',
    build: {
      target: 'es2022',
      outDir,
      emptyOutDir: true,
      lib: {
        entry,
        formats: ['iife'],
        name: 'SemTextFileSafe',
        fileName: () => 'file-safe-elements.js',
      },
    },
  });
  const code = readFileSync(resolve(outDir, 'file-safe-elements.js'), 'utf8');
  rmSync(outDir, { recursive: true, force: true });
  return code;
}

const fileSafe = await fileSafeBundle();
const js = banner('runtime bundle (latest)',
  `vendored runtime v0.9.7 (verbatim) + semtext.dev v0.6 extension layer (global SemTextV06, v${'0.6'}) + file-safe agent-kit element set (inline-registered, SEMTEX-085).`) +
  vendored.trimEnd() + '\n\n' + extension + '\n\n' + fileSafe + '\n';

for (const out of OUTS) {
  mkdirSync(resolve(out, 'themes'), { recursive: true });
  writeFileSync(resolve(out, 'semtext.css'), css);
  writeFileSync(resolve(out, 'semtext.js'), js);
  for (const [src, name] of THEME_FILES) {
    writeFileSync(resolve(out, 'themes', name), readFileSync(resolve(repo, src), 'utf8'));
  }
  writeFileSync(resolve(out, 'VERSION.md'), versionMd());
  console.log(`built ${out}`);
}
console.log(`semtext.css ${(css.length / 1024).toFixed(1)} KB, semtext.js ${(js.length / 1024).toFixed(1)} KB`);
