// @vitest-environment happy-dom
/**
 * SEMTEX-085 item 6 — the two local file:// page forms must register the
 * agent-kit element families without any chunk fetch:
 *
 *   (a) a local page with a relative <script src> to latest/semtext.js
 *   (b) a single-file page inlining the dist/semtext.js build output
 *
 * Chromium blocks module import and fetch under file://, so the manifest +
 * lazy-chunk loading path never runs there: registration must be
 * synchronous inside the bundle itself (scripts/entries/file-safe-elements.ts,
 * appended to latest/ by build-latest.mjs and added to the dist/semtext.js
 * artifact via the semtext-single-file.ts wrapper entry).
 *
 * Each test loads the real bundle into a happy-dom window as a classic
 * <script> with fetch disabled, then asserts the three tags register and
 * the authored open-question form wires its light-DOM answer chrome
 * (one labelled textarea per <question> entry + the copy affordance) and
 * sem-view-menu renders. sem-open-question stays a claim stub by design
 * (registration only, never upgrades — same pattern as sem-option).
 */
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { Window } from 'happy-dom';
import { describe, expect, it } from 'vitest';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SEMTEXT = 'app/backend/priv/static/semtext';
const latestPath = resolve(repo, SEMTEXT, 'latest/semtext.js');
const distPath = resolve(repo, 'dist/semtext.js');

const latestJs = readFileSync(latestPath, 'utf8');
const distJs = existsSync(distPath) ? readFileSync(distPath, 'utf8') : null;

const AUTHORED = `
<sem-note>control</sem-note>
<sem-open-questions id="oqs1">
  <sem-open-question><question>Will the form survive file://?</question></sem-open-question>
  <sem-open-question><question>Second probe question?</question></sem-open-question>
</sem-open-questions>
<sem-view-menu id="vm1"></sem-view-menu>
`;

function bundleWindow(bundle) {
  const window = new Window({ url: 'file:///probe/index.html' });
  const fetchCalls = [];
  // file:// constraint: any fetch must fail — the bundle must not need one
  // to register the element families.
  window.fetch = (input) => {
    fetchCalls.push(String(input));
    return Promise.reject(new Error('file://: fetch blocked'));
  };
  window.document.body.innerHTML = AUTHORED;
  // Load the bundle as a classic global script. happy-dom 20.x does not
  // evaluate <script> elements appended after page load (real browsers
  // do), so eval in the window's global scope instead — same semantics
  // (global bindings, this === window, bare customElements resolves).
  window.eval(bundle);
  window.__fetchCalls = fetchCalls;
  return window;
}

async function probe(window) {
  await window.happyDOM.waitUntilComplete();
  const doc = window.document;
  const oqs = doc.querySelector('#oqs1');
  const vm = doc.querySelector('#vm1');
  const ce = window.customElements;
  return {
    fetchCalls: window.__fetchCalls,
    collectionDefined: !!ce.get('sem-open-questions'),
    stubDefined: !!ce.get('sem-open-question'),
    menuDefined: !!ce.get('sem-view-menu'),
    controlDefined: !!ce.get('sem-note'),
    textareas: oqs ? oqs.querySelectorAll('textarea').length : 0,
    copyButtons: oqs ? oqs.querySelectorAll('button').length : 0,
    menuNodes: vm ? (vm.shadowRoot ?? vm).querySelectorAll('*').length : 0,
  };
}

const CASES = [['(a) latest/semtext.js (relative-link form)', latestJs]];
if (distJs) CASES.push(['(b) dist/semtext.js (single-file form)', distJs]);

describe.each(CASES)('file-safe element set — %s', (_label, bundle) => {
  it('registers sem-open-question(s) + sem-view-menu synchronously, no fetch', async () => {
    const r = await probe(bundleWindow(bundle));
    expect(r.fetchCalls, 'bundle must register elements without fetch').toEqual([]);
    expect(r.collectionDefined, 'sem-open-questions').toBe(true);
    expect(r.stubDefined, 'sem-open-question claim stub').toBe(true);
    expect(r.menuDefined, 'sem-view-menu').toBe(true);
    expect(r.controlDefined, 'sem-note control (bundle itself still works)').toBe(true);
  });

  it('wires the authored answer form in light DOM + renders the view menu', async () => {
    const r = await probe(bundleWindow(bundle));
    expect(r.textareas, 'one labelled textarea per <question> entry').toBe(2);
    expect(r.copyButtons, 'the copy affordance').toBeGreaterThanOrEqual(1);
    expect(r.menuNodes, 'sem-view-menu renders').toBeGreaterThanOrEqual(3);
  });
});

if (!distJs) {
  it.skip('dist/semtext.js form skipped — run `node scripts/build.mjs` first', () => {});
}
