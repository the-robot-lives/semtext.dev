// CI-runnable Chrome display tests for sem-open-questions (SEMTEX-082,
// reopened round 5). Real Chrome via playwright-core — headless by default,
// headed with DISPLAY_TEST_HEADED=1, executable via SEMTEXT_CHROME. Skips
// loudly when no Chrome is installed. Layout checks run in every cell;
// a bounded screenshot set lands in .tmp/display-test-shots/.
// @vitest-environment node
import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { mkdirSync, readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { repo, writeFixtures, launchChrome, openCase, THEMES } from './helpers.mjs';

const SHOTS = join(repo, '.tmp/display-test-shots');
const TYPED = 'Typed check line one.\n\nSecond paragraph of the typed sample answer, long enough to exercise wrapping: the quick brown fox jumps over the lazy dog repeatedly until the box must grow or scroll.\n\nThird line.';

let browser, version, pages, context;
let launched = { skip: 'not probed yet' };
try { launched = await launchChrome({ headed: process.env.DISPLAY_TEST_HEADED === '1' }); }
catch (e) { launched = { skip: `Chrome launch failed: ${String(e).slice(0, 120)}` }; }
const chromeMissing = !!launched.skip;

beforeAll(async () => {
  if (chromeMissing) return;
  browser = launched.browser;
  version = launched.version;
  context = launched.context;
  mkdirSync(SHOTS, { recursive: true });
  const dist = readFileSync(join(repo, 'dist/semtext.js'), 'utf8');
  pages = writeFixtures(dist);
}, 30_000);
afterAll(async () => { try { await browser?.close(); } catch {} });

describe.skipIf(chromeMissing)('sem-open-questions display (real Chrome)', () => {
  it.skipIf(chromeMissing)('has a Chrome runtime', () => {
    expect(String(version)).toMatch(/^\d+\.\d+\.\d+/); // browser.version() is the bare version
  });

  // file:// pages share ONE localStorage origin: the rel loop's saved answers
  // otherwise leak into every later single-form cell (restored answers
  // pre-grow boxes and corrupt grow/clipping measurements). One throwaway
  // page per test wipes storage; the restored-persistence test still saves
  // and reads WITHIN itself after this clears.
  beforeEach(async () => {
    if (chromeMissing) return;
    const p = await context.newPage();
    await p.goto(pages['c1-rel']);
    await p.evaluate(() => localStorage.clear());
    await p.close();
  }, 15_000);

  const geometry = (page) => page.evaluate(() => {
    const vw = window.innerWidth;
    const boxes = [];
    for (const coll of document.querySelectorAll('sem-open-questions')) {
      const r = coll.getBoundingClientRect();
      boxes.push({ el: coll.tagName, x: r.x, y: r.y, w: r.width, h: r.height });
      for (const t of coll.querySelectorAll('textarea')) {
        const b = t.getBoundingClientRect();
        boxes.push({ el: 'textarea', x: b.x, w: b.width, h: b.height, sh: t.scrollHeight, ch: t.clientHeight });
      }
      for (const bar of coll.querySelectorAll('.sem-open-questions-bar')) {
        const b = bar.getBoundingClientRect();
        boxes.push({ el: 'bar', x: b.x, y: b.y, w: b.width, h: b.height });
      }
    }
    const noOverflow = document.documentElement.scrollWidth <= vw + 1;
    const inViewport = boxes.every((b) => b.x >= -1 && b.x + b.w <= vw + 1);
    const contains = (a, b) => b.x >= a.x - 1 && b.y >= a.y - 1 && b.x + b.w <= a.x + a.w + 1 && b.y + b.h <= a.y + a.h + 1;
    const bars = boxes.filter((b) => b.el === 'bar');
    const colls = boxes.filter((b) => b.el !== 'textarea' && b.el !== 'bar');
    let overlap = false;
    const chrome = [...colls, ...bars];
    for (let i = 0; i < chrome.length; i++) for (let j = i + 1; j < chrome.length; j++) {
      const a = chrome[i], b = chrome[j];
      if (contains(a, b) || contains(b, a)) continue;
      const ix = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x));
      const iy = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
      if (ix > 2 && iy > 2) overlap = true;
    }
    return { noOverflow, inViewport, overlap, textareas: boxes.filter((b) => b.el === 'textarea') };
  });

  // typed answers grow the box instead of scrolling inside it
  for (const form of ['rel', 'single']) {
    it(`[${form}] typed answer grows the textarea (no internal scroll)`, async () => {
      const page = await openCase(context, pages, `c2-${form}`);
      const before = await page.evaluate(() => {
        const ta = document.querySelector('sem-open-questions textarea');
        return { ch: ta.clientHeight, sh: ta.scrollHeight };
      });
      await page.evaluate((text) => {
        const ta = document.querySelector('sem-open-questions textarea');
        ta.focus();
        document.execCommand('insertText', false, text);
      }, TYPED);
      const after = await page.evaluate(() => {
        const ta = document.querySelector('sem-open-questions textarea');
        return { ch: ta.clientHeight, sh: ta.scrollHeight, val: ta.value.length, h: ta.style.height };
      });
      expect(after.val).toBeGreaterThanOrEqual(TYPED.length);
      expect(after.sh).toBeLessThanOrEqual(after.ch + 4); // fully visible
      expect(after.ch).toBeGreaterThan(before.ch); // box actually grew
      await page.screenshot({ path: resolve(SHOTS, `typed-${form}.png`), fullPage: true });
      await page.close();
    }, 20_000);

    it(`[${form}] restored (saved) answers arrive pre-grown`, async () => {
      // page A: type + save; page B: fresh load — box shows the full answer
      const a = await openCase(context, pages, `c2-${form}`);
      await a.evaluate((text) => {
        const ta = document.querySelector('sem-open-questions textarea');
        ta.focus();
        document.execCommand('insertText', false, text);
      }, TYPED);
      await a.waitForTimeout(200); // save debounces via input events
      const b = await openCase(context, pages, `c2-${form}`);
      const restored = await b.evaluate(() => {
        const ta = document.querySelector('sem-open-questions textarea');
        return { val: ta.value.length, ch: ta.clientHeight, sh: ta.scrollHeight };
      });
      expect(restored.val).toBeGreaterThanOrEqual(TYPED.length);
      expect(restored.sh).toBeLessThanOrEqual(restored.ch + 4);
      await b.screenshot({ path: resolve(SHOTS, `restored-${form}.png`), fullPage: true });
      await a.close(); await b.close();
    }, 20_000);

    it(`[${form}] geometry: no overflow, boxes in viewport, no sibling overlaps (10 questions @ 375/1280)`, async () => {
      for (const width of [375, 1280]) {
        const page = await openCase(context, pages, `c2-${form}`);
        await page.setViewportSize({ width, height: 900 });
        const g = await geometry(page);
        expect(g.noOverflow, `no horizontal overflow @${width}`).toBe(true);
        expect(g.inViewport, `boxes inside viewport @${width}`).toBe(true);
        expect(g.overlap, `no sibling chrome overlap @${width}`).toBe(false);
        await page.close();
      }
    }, 30_000);

    it(`[${form}] very long question label wraps without clipping (c3 @ 375)`, async () => {
      const page = await openCase(context, pages, `c3-${form}`);
      await page.setViewportSize({ width: 375, height: 900 });
      const r = await page.evaluate(() => {
        const q = document.querySelector('sem-open-question');
        const ta = q.querySelector('textarea');
        // the label is the AUTHORED content of q — everything before the
        // generated textarea (the textarea lives INSIDE sem-open-question,
        // so q's own bottom is always below ta.top and cannot anchor this check)
        const range = document.createRange();
        let labelBottom = 0;
        for (const node of q.childNodes) {
          if (node === ta) break;
          range.selectNodeContents(node);
          const rc = range.getBoundingClientRect();
          if (rc.height > 0) labelBottom = Math.max(labelBottom, rc.bottom);
        }
        const qr = q.getBoundingClientRect();
        const tar = ta.getBoundingClientRect();
        return { qW: qr.width, taW: tar.width, taTop: tar.top, labelBottom, vw: window.innerWidth };
      });
      expect(r.qW).toBeLessThanOrEqual(r.vw + 1);
      expect(r.taW).toBeLessThanOrEqual(r.vw + 1);
      expect(r.labelBottom).toBeGreaterThan(0); // authored label found and measured
      expect(r.taTop).toBeGreaterThanOrEqual(r.labelBottom - 1); // answer below the label
      await page.screenshot({ path: resolve(SHOTS, `longq-${form}.png`), fullPage: true });
      await page.close();
    }, 20_000);

    it(`[${form}] focus outline visible on the answer box`, async () => {
      const page = await openCase(context, pages, `c1-${form}`);
      const focus = await page.evaluate(() => {
        const ta = document.querySelector('sem-open-questions textarea');
        ta.focus();
        const s = getComputedStyle(ta);
        const ow = parseFloat(s.outlineWidth) || 0;
        return (s.outlineStyle !== 'none' && ow > 0) || (s.boxShadow && s.boxShadow !== 'none');
      });
      expect(focus).toBe(true);
      await page.close();
    }, 20_000);

    it(`[${form}] copy output matches the on-screen answers`, async () => {
      const page = await openCase(context, pages, `c2-${form}`);
      await page.evaluate((text) => {
        const ta = document.querySelector('sem-open-questions textarea');
        ta.focus();
        document.execCommand('insertText', false, text);
      }, TYPED);
      const copy = await page.evaluate(async () => {
        document.querySelector('.sem-open-questions-copy').click();
        await new Promise((r) => setTimeout(r, 300));
        const text = await navigator.clipboard.readText();
        const vals = [...document.querySelectorAll('sem-open-questions textarea')].map((t) => t.value);
        const missing = vals.filter((v) => v.trim() && !text.includes(v.trim().slice(0, 40)));
        return { ok: missing.length === 0, missing: missing.length, clipLen: text.length };
      });
      expect(copy.clipLen).toBeGreaterThan(0);
      expect(copy.missing, 'clipboard carries every on-screen answer').toBe(0);
      await page.close();
    }, 20_000);

    for (const [name, theme] of Object.entries(THEMES)) {
      it(`[${form}] theme ${name}: element chrome readable, no overlaps`, async () => {
        const page = await openCase(context, pages, `c2-${form}`, { theme });
        const res = await page.evaluate(() => {
          const lum = (c) => {
            const m = c.match(/\d+(\.\d+)?/g);
            if (!m) return null;
            const [r, g, b] = m.slice(0, 3).map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); });
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          };
          const ratio = (f, b) => { const l1 = lum(f), l2 = lum(b); return (l1 == null || l2 == null) ? null : (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
          const ta = document.querySelector('sem-open-questions textarea');
          const copy = document.querySelector('.sem-open-questions-copy');
          const ts = getComputedStyle(ta), cs = getComputedStyle(copy);
          const g = { boxes: [] };
          for (const coll of document.querySelectorAll('sem-open-questions')) {
            for (const t of coll.querySelectorAll('textarea')) {
              const b = t.getBoundingClientRect();
              g.boxes.push({ x: b.x, w: b.width, h: b.height, sh: t.scrollHeight, ch: t.clientHeight });
            }
          }
          return {
            taRatio: ratio(ts.color, ts.backgroundColor),
            copyRatio: ratio(cs.color, cs.backgroundColor),
            taNotClipped: g.boxes.every((b) => b.sh <= b.ch + 4),
            inViewport: g.boxes.every((b) => b.x >= -1 && b.x + b.w <= window.innerWidth + 1),
          };
        });
        expect(res.taRatio, `textarea text vs bg >= 2.5 (got ${res.taRatio})`).toBeGreaterThanOrEqual(2.5);
        expect(res.copyRatio).toBeGreaterThanOrEqual(2.5);
        expect(res.taNotClipped).toBe(true);
        expect(res.inViewport).toBe(true);
        if (name === 'dark' || name === 'nocturne-console' || name === 'editorial-settings') {
          await page.screenshot({ path: resolve(SHOTS, `theme-${name}-${form}.png`), fullPage: true });
        }
        await page.close();
      }, 20_000);
    }

    it(`[${form}] zoom 200%: layout holds, textarea grows under zoom`, async () => {
      const page = await openCase(context, pages, `c2-${form}`);
      await page.setViewportSize({ width: 640, height: 450 });
      await page.evaluate(() => { document.documentElement.style.zoom = '2'; });
      await page.evaluate((text) => {
        const ta = document.querySelector('sem-open-questions textarea');
        ta.focus();
        document.execCommand('insertText', false, text);
      }, TYPED);
      // CSS zoom does not fire window resize, so the px height written at
      // input time can go stale under the new metrics. A real viewport
      // change DOES fire resize — the element must re-grow and the box must
      // end fully visible (this is exactly the round-5 resize fix's promise).
      await page.setViewportSize({ width: 620, height: 450 });
      // the re-grow after a real viewport change is the round-5 fix's
      // promise; under zoom the recompute is larger — wait for it bounded
      // (a timeout here IS the failure: the box never re-fits)
      await page.waitForFunction(() => {
        const t = document.querySelector('sem-open-questions textarea');
        return !!t && t.scrollHeight <= t.clientHeight + 4;
      }, null, { timeout: 4000 });
      const g = await geometry(page);
      expect(g.noOverflow).toBe(true);
      expect(g.inViewport).toBe(true);
      const ta = await page.evaluate(() => {
        const t = document.querySelector('sem-open-questions textarea');
        return { sh: t.scrollHeight, ch: t.clientHeight };
      });
      expect(ta.sh).toBeLessThanOrEqual(ta.ch + 4);
      await page.screenshot({ path: resolve(SHOTS, `zoom200-${form}.png`), fullPage: true });
      await page.close();
    }, 20_000);

    it(`[${form}] view menu opens over the form without covering it destructively`, async () => {
      const page = await openCase(context, pages, `c2-${form}`);
      // sem-view-menu is LIGHT DOM (no shadow root): trigger and panel are
      // :scope children of the element itself.
      const opened = await page.evaluate(() => {
        const vm = document.querySelector('sem-view-menu');
        const btn = vm?.querySelector(':scope > .sem-view-menu-trigger');
        if (!btn) return false;
        btn.click();
        const panel = vm?.querySelector(':scope > .sem-view-menu-panel');
        return btn.getAttribute('aria-expanded') === 'true' && !!panel && !panel.hidden;
      });
      expect(opened, 'view menu trigger found and toggles open').toBe(true);
      await page.waitForTimeout(250);
      const g = await geometry(page);
      expect(g.noOverflow).toBe(true);
      await page.screenshot({ path: resolve(SHOTS, `menu-open-${form}.png`), fullPage: true });
      await page.close();
    }, 20_000);

    // ── SEMTEX-083 round 6: the view menu must be real floating chrome on a
  // real SemText document. These three checks exist because round 5's
  // fixtures were bare <main> pages and sem-view-menu had no vocabulary
  // CSS: the trigger sat at the page bottom as a grey default button and
  // the open panel pushed content down — none of which the old checks
  // could see. ──

  it(`[${form}] view menu floats at the top of the window, clear of the reader bar`, async () => {
    const page = await openCase(context, pages, `c2-${form}`);
    // with a reader bar present, its measured offset must exist first (the
    // trigger's top clears it); fixtures without a reader assert the rest
    const hasReader = await page.evaluate(() => !!document.querySelector('sem-reader'));
    if (hasReader) {
      await page.waitForFunction(
        () => (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sem-reader-offset')) || 0) > 0,
        null, { timeout: 4000 },
      );
    }
    const m = await page.evaluate(() => {
      const vm = document.querySelector('sem-view-menu');
      const btn = vm?.querySelector(':scope > .sem-view-menu-trigger');
      if (!vm || !btn) return { present: false };
      const before = btn.getBoundingClientRect();
      window.scrollTo(0, 600);
      const after = btn.getBoundingClientRect();
      const offset = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sem-reader-offset')) || 0;
      return {
        present: true,
        top: before.top,
        floats: getComputedStyle(vm).position === 'fixed',
        inTopPart: before.top >= 0 && before.top < window.innerHeight * 0.25,
        clearOfBar: before.top >= offset - 1,
        staysPutOnScroll: Math.abs(after.top - before.top) < 2,
      };
    });
    expect(m.present, 'view menu trigger present').toBe(true);
    expect(m.floats, 'menu host is fixed (floats, not in page flow)').toBe(true);
    expect(m.inTopPart, `trigger in top quarter of window (top=${m.top})`).toBe(true);
    expect(m.clearOfBar, 'trigger clears the reader bar offset').toBe(true);
    expect(m.staysPutOnScroll, 'trigger holds its viewport spot while the page scrolls').toBe(true);
    await page.screenshot({ path: resolve(SHOTS, `menu-float-${form}.png`) });
    await page.close();
  }, 20_000);

  it(`[${form}] open menu overlaps the page without moving it`, async () => {
    const page = await openCase(context, pages, `c2-${form}`);
    await page.setViewportSize({ width: 375, height: 667 }); // narrow: the panel genuinely crosses the column
    // post-resize reflow settles first (the reader re-measures its offset
    // and body padding): sample scrollHeight twice, 120ms apart, before
    // trusting any before/after comparison
    await page.waitForFunction(
      () => { const h = document.documentElement.scrollHeight; return new Promise((r) => setTimeout(() => r(h === document.documentElement.scrollHeight), 120)); },
      null, { timeout: 3000 },
    );
    const probe = () => page.evaluate(() => {
      const h = document.querySelector('h1').getBoundingClientRect();
      return { docH: document.documentElement.scrollHeight, h1Top: h.top, h1Left: h.left };
    });
    const before = await probe();
    await page.evaluate(() => document.querySelector('sem-view-menu .sem-view-menu-trigger').click());
    await page.waitForTimeout(150);
    const after = await probe();
    const over = await page.evaluate(() => {
      const vm = document.querySelector('sem-view-menu');
      const panel = vm?.querySelector(':scope > .sem-view-menu-panel');
      if (!panel || panel.hidden) return { open: false };
      const pr = panel.getBoundingClientRect();
      let overlapArea = 0;
      for (const el of document.querySelectorAll('h1, h2, section p, table, pre')) {
        const r = el.getBoundingClientRect();
        const ix = Math.max(0, Math.min(pr.right, r.right) - Math.max(pr.left, r.left));
        const iy = Math.max(0, Math.min(pr.bottom, r.bottom) - Math.max(pr.top, r.top));
        overlapArea = Math.max(overlapArea, ix * iy);
      }
      return { open: true, overlapArea };
    });
    expect(over.open, 'menu opens').toBe(true);
    expect(over.overlapArea, 'open panel floats over on-page content').toBeGreaterThan(200);
    expect(after.docH, 'document height unchanged by opening the menu (no push-down)').toBe(before.docH);
    expect(after.h1Top, 'h1 vertical position unchanged').toBeCloseTo(before.h1Top, 0);
    expect(after.h1Left, 'h1 horizontal position unchanged').toBeCloseTo(before.h1Left, 0);
    await page.screenshot({ path: resolve(SHOTS, `menu-overlap-${form}.png`) });
    await page.close();
  }, 20_000);

  it(`[${form}] page font and column width match a normal SemText page`, async () => {
    const page = await openCase(context, pages, `c2-${form}`);
    const m = await page.evaluate(() => {
      const doc = document.querySelector('sem-enhanced-document');
      if (!doc) return { present: false };
      const cs = getComputedStyle(doc);
      const r = doc.getBoundingClientRect();
      return {
        present: true,
        font: cs.fontFamily.replace(/"/g, ''),
        maxW: cs.maxWidth,
        w: r.width,
        centered: Math.abs((r.left + r.right) / 2 - window.innerWidth / 2) < 2,
      };
    });
    expect(m.present, 'fixture renders a real sem-enhanced-document root').toBe(true);
    expect(m.font, 'font is the vocabulary stack (system-ui, sans-serif)').toBe('system-ui, sans-serif');
    expect(m.maxW, 'column capped at the vocabulary measure (--sem-measure default 44rem = 704px @16px root)').toBe('704px');
    expect(m.w, 'column actually capped (measure + side padding)').toBeLessThanOrEqual(704 + 33);
    expect(m.centered, 'column centered in the viewport').toBe(true);
    await page.close();
  }, 20_000);

  // Selvage round 7: at narrow widths the floating view trigger must never
  // sit on top of the reader bar's controls (closed menu state).
  it(`[${form}] view trigger never overlaps the reader-bar Print button (375/768)`, async () => {
    for (const width of [375, 768]) {
      const page = await openCase(context, pages, `c2-${form}`);
      await page.setViewportSize({ width, height: 900 });
      await page.waitForTimeout(300); // reader offset + bar layout settle
      const m = await page.evaluate(() => {
        const rect = (el) => {
          const r = el.getBoundingClientRect();
          return { x: Math.round(r.x * 10) / 10, y: Math.round(r.y * 10) / 10, w: Math.round(r.width * 10) / 10, h: Math.round(r.height * 10) / 10 };
        };
        const trig = document.querySelector('.sem-view-menu-trigger');
        const chrome = document.querySelector('.sem-reader-chrome');
        const print = chrome ? [...chrome.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Print') : null;
        return {
          trig: trig ? rect(trig) : null,
          print: print ? rect(print) : null,
          chromeH: chrome ? rect(chrome).h : null,
          offset: getComputedStyle(document.documentElement).getPropertyValue('--sem-reader-offset').trim(),
        };
      });
      if (!m.trig || !m.print) throw new Error(`selector drift @${width}: trig=${!!m.trig} print=${!!m.print}`);
      const sep = m.trig.y + m.trig.h <= m.print.y + 0.5 || m.print.y + m.print.h <= m.trig.y + 0.5
        || m.trig.x + m.trig.w <= m.print.x + 0.5 || m.print.x + m.print.w <= m.trig.x + 0.5;
      expect(sep, `trigger and Print rects intersect @${width}: trigger=${JSON.stringify(m.trig)} print=${JSON.stringify(m.print)} offset=${m.offset} chromeH=${m.chromeH}`).toBe(true);
      await page.close();
    }
  }, 30_000);

  it(`[${form}] print: no horizontal overflow`, async () => {
      const page = await openCase(context, pages, `c2-${form}`);
      await page.emulateMedia({ media: 'print' });
      await page.waitForTimeout(150);
      const print = await page.evaluate(() => ({
        noOverflow: document.documentElement.scrollWidth <= window.innerWidth + 1,
      }));
      expect(print.noOverflow).toBe(true);
      await page.emulateMedia({ media: null });
      await page.close();
    }, 20_000);
  }
});
