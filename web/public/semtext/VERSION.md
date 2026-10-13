# SemText bundles served by this landing page

`semtext-fallback.js` and `themes/` are copied verbatim from the
`dist/` output of `noizu-labs-ml/npl-enhanced-content`:

- version: 0.1.0 (dist `package.json`)
- dist commit: `0f5a8cf8fd0de3ada76c8fa2b10fe7f576d3d6c2` (2026-10-07)
- copied: 2026-10-13

They are loaded on demand, same-origin from `public/semtext/`, by the
hero window's Render control (`web/components/hero-window.tsx`). No CDN,
no build step: the file the browser gets is the file the project ships.
The bundle installs the global `SemTextFallback`; the page sets
`window.__semJsOff` before injecting it so nothing auto-wires the whole
document, then calls `SemTextFallback.enhance(document)` for the rendered
view only.

## Local patch (2026-10-13) — diverges from dist

`themes/_vocabulary.css` and `themes/minimal-tech-light.css` carry a
contrast fix NOT yet in dist commit `0f5a8cf`:

- `_vocabulary.css`: the body paint rule is scoped to `[data-sem-theme]`
  instead of `body`. When a theme mounts on an embedded subtree (this
  landing puts `data-sem-theme` on the hero pane div), the tokens are
  undefined at body scope, the old rule resolved `var(--sem-fg)` to
  nothing, and every card inherited UA black — note/callout body and
  flashcard statement rendered near-invisible black-on-slate (1.44:1).
- `minimal-tech-light.css`: dark `--sem-muted` `#94a3b8` → `#cbd5e1`
  (callout labels and flashcard conclusions: 5.71 → 9.85:1 on the
  card surface).

`noizu-labs-ml/npl-enhanced-content` needs the same two changes in its
source theme; until then, re-copying dist over `themes/` will regress
this fix. Contrast ratios verified in headless Chrome against the
served page (see the landing contrast commit for the numbers).

## Lazy bundle (2026-10-13) — semtext-lazy.js + chunks/

`semtext-lazy.js`, `semtext-manifest.json` and `chunks/` are copied
verbatim from the `dist/` output of `noizu-labs-ml/npl-enhanced-content`:

- source branch: `feat/lazy-opt-in` (commit `cdf4356`, on top of
  `feat/semtext-lazy` which is ahead of the `feat/lit-only-bundle`
  one-bundle surface; the sem-md Markdown renderer itself is unchanged
  from that surface)
- copied: 2026-10-13

The reference page's sem-md example (`/reference/`, `/elements/`) loads
the sem-md chunk through this loader, scoped to the example: the page sets
`window.__semLazyOff` before injecting `semtext-lazy.js`, then calls
`window.SemTextLazy.hydrate(pane)` — exactly one chunk download
(`chunks/sem-md.js` plus its static imports), no document-wide scan, so
the pages' other sem-* markup stays authored prose.

`themes/` here is NOT overwritten by this copy and still carries the
local contrast patch documented above — the lazy chunks need no new CSS.

## NPL bundle (2026-10-13) — npl-lazy.js + npl-chunks/

`npl-lazy.js`, `npl-manifest.json` and `npl-chunks/` are copied verbatim
from the `dist/` output of `noizu-labs-ml/npl-enhanced-content`:

- source branch: `develop` (commit `9e038ca`, the first state whose lazy
  phase emits the npl namespace — `scripts/build.mjs` builds
  `dist/npl-lazy.js`, `dist/npl-chunks/` and `dist/npl-manifest.json`
  from `src/lit/npl/npl-*.ts`)
- copied: 2026-10-13
- manifest: all 20 `npl-*` components (one chunk each plus the shared
  `npl-chunks/shared-*.js`); the site's reference surfaces 19 of them —
  `npl-example` is a placeholder the reference deliberately omits

The reference pages' npl examples (`/reference/<tag>/`) load this loader
on the first Render (`web/components/example-viewer.tsx`,
`bootNplRuntime`). Unlike `semtext-lazy.js` this loader exposes no
window handle and honours no opt-out flag: it runs its document-wide
scan the moment it executes. That is acceptable here because a reference
page's only live `npl-*` markup is the example's render pane — the scan
is the pane-scoped wiring. Every pane element imports its manifest chunk
(`npl-chunks/<tag>.js`, resolved against the loader's own URL) and the
Lit custom element upgrades in place.

The sem-* artifacts above are UNCHANGED by this copy and stay pinned to
their documented sources; do not overwrite them with develop's dist
without re-checking `semtext-lazy.js`'s `window.__semLazyOff` /
`SemTextLazy` surface, which the reference's sem-md example depends on.
