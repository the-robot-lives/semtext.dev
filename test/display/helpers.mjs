// Display-test helpers: real Chrome (headed when asked, headless otherwise)
// driven through playwright-core, plus fixture generation for both file://
// forms. No bundled browser download — playwright-core + system Chrome.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
export { repo };

export function findChrome() {
  if (process.env.SEMTEXT_CHROME && existsSync(process.env.SEMTEXT_CHROME)) return process.env.SEMTEXT_CHROME;
  const candidates = [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser',
  ];
  return candidates.find((c) => existsSync(c)) || null;
}

const LONG_Q = 'This is a deliberately very long sample question used to check that the question label wraps cleanly across many lines without overflowing its container, without clipping its descenders, and without overlapping the answer area below it, even at narrow viewport widths; it continues for a while so that line-wrapping behaviour is exercised thoroughly across the whole label, including punctuation, hyphenated-compound words like state-of-the-art, and long unbroken tokens such as supercalifragilisticexpialidocious-adjacent placeholder strings.';
const QUESTIONS_10 = [
  'Which sample section needs a clearer opening line?', 'Does the second example follow from the first?',
  'What generic term best labels the middle step?', 'Where does the sample workflow start?',
  'Which claim here needs a citation?', 'Is the tone consistent across paragraphs?',
  'What would you rename this sample section to?', 'Does the example contradict the summary?',
  'Which sentence is redundant?', 'What question would you ask the author?',
];

function questions(n, texts) {
  return Array.from({ length: n }, (_, i) =>
    `      <sem-open-question><question>${texts[i % texts.length]}${i >= texts.length ? ` (sample variant ${i + 1})` : ''}</question></sem-open-question>`)
    .join('\n');
}

const CONTENT = {
  c1: `<sem-open-questions id="c1">\n${questions(1, ['What is the one thing this sample section should clarify?'])}\n</sem-open-questions>`,
  c2: `<sem-open-questions id="c2">\n${questions(10, QUESTIONS_10)}\n</sem-open-questions>`,
  c3: `<sem-open-questions id="c3">\n      <sem-open-question><question>${LONG_Q}</question></sem-open-question>\n</sem-open-questions>`,
  c4: `<sem-open-questions id="c4">\n${questions(2, ['Give a long sample answer covering several paragraphs.', 'Summarise the sample in one sentence.'])}\n</sem-open-questions>`,
  c5: `<p>Generic sample paragraph beside a code block:</p>\n<sem-code lang="elixir" filename="sample.ex"><pre><code>defmodule Sample.Doctest do\n  def add(a, b), do: a + b\nend</code></pre></sem-code>\n<sem-open-questions id="c5">\n${questions(2, ['Does the sample code match the prose beside it?', 'Which line would you simplify first?'])}\n</sem-open-questions>`,
  c6: `<p>Generic sample paragraph beside a table:</p>\n<sem-table><table><thead><tr><th>Sample column A</th><th>Sample column B</th></tr></thead>\n<tbody><tr><td>alpha row</td><td>42</td></tr><tr><td>a much longer cell to exercise table width behaviour beside the form</td><td>3</td></tr></tbody></table></sem-table>\n<sem-open-questions id="c6">\n${questions(2, ['Which sample row needs a second source?', 'Does the table need a caption?'])}\n</sem-open-questions>`,
};

// Writes both file:// forms for each content case; returns their file URLs.
// Links use `depthUp` relative hops to reach the repo root (default 3:
// test/display/.fixtures/ → display → test → root). The single form inlines
// the dist bundle at the marker ON DISK (driver-identical escaping), so the
// suite exercises the true single-file form, not a CDP-injected placeholder.
export function writeFixtures(distBundle, { dir = join(repo, 'test/display/.fixtures'), depthUp = 3 } = {}) {
  const rel = (...p) => Array.from({ length: depthUp }, () => '..').join('/') + '/' + p.join('/');
  mkdirSync(dir, { recursive: true });
  const pages = {};
  // Real SemText pages: the house skeleton (spec/conventions.html §1) —
  // sem-enhanced-document root, sem-reader first child, titled content.
  // No shell overrides: the vocabulary owns measure, margin and padding,
  // exactly as on any normal SemText page. The menu case carries
  // sem-view-menu in a header region (its spec placement).
  const titles = {
    c1: 'Sample clarification notes', c2: 'Sample reading survey', c3: 'Sample long-form questions',
    c4: 'Sample answer prompts', c5: 'Sample code review notes', c6: 'Sample table review notes',
  };
  const menu = (c) => (c === 'c2' ? '<header><sem-view-menu id="menu"></sem-view-menu></header>\n' : '');
  const body = (single, c, content) => `<!doctype html>
<html lang="en" data-theme="light">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>sem-open-questions display test (generic sample)</title>
    <link rel="stylesheet" href="${rel('app/backend/priv/static/semtext/latest/semtext.css')}">
</head>
<body>
<sem-enhanced-document role="main">
  <sem-reader controls="outline,progress,focus,type,color,print,audience"></sem-reader>
${menu(c)}<h1 data-kind="title">${titles[c]}</h1>
<section>
${content}
</section>
</sem-enhanced-document>
${single ? '<script>/*__SEMTEXT_BUNDLE__*/</script>' : `    <script src="${rel('app/backend/priv/static/semtext/latest/semtext.js')}"></script>`}
</body>
</html>`;
  const distSafe = String(distBundle).replace(/<\/script/gi, '<\\/script');
  for (const [c, content] of Object.entries(CONTENT)) {
    for (const form of ['rel', 'single']) {
      const f = resolve(dir, `${c}-${form}.html`);
      // Function replacement: a string replacement would pattern-expand `$&`/`` $` ``/`$'`
      // sequences that occur freely in the minified bundle, corrupting the inlined script.
      const html = body(form === 'single', c, content)
        .replace('/*__SEMTEXT_BUNDLE__*/', () => (form === 'single' ? distSafe : ''));
      writeFileSync(f, html);
      pages[`${c}-${form}`] = `file://${f}`;
    }
  }
  return pages;
}

export async function launchChrome({ headed = false } = {}) {
  const exe = findChrome();
  if (!exe) return { skip: 'no system Chrome found (set SEMTEXT_CHROME)' };
  const { chromium } = await import('playwright-core');
  const profile = mkdtempSync(join(tmpdir(), 'semtext-display-test-'));
  // launchPersistentContext, not a --user-data-dir launch arg: playwright-core
  // rejects the arg form outright (launch() throws), which made the whole
  // suite self-skip. Persistent context gives us the temp profile AND the
  // default context in one call.
  const context = await chromium.launchPersistentContext(profile, {
    executablePath: exe, headless: !headed,
    args: ['--no-first-run', '--no-default-browser-check'],
  });
  const browser = context.browser();
  const version = browser ? browser.version() : 'chrome';
  try { await context.grantPermissions(['clipboard-read', 'clipboard-write']); } catch {}
  return { browser, version, context };
}

export const THEMES = {
  default: { semTheme: null, dataTheme: 'light', colorScheme: 'light', css: [] },
  dark: { semTheme: null, dataTheme: 'dark', colorScheme: 'dark', css: [] },
  'minimal-tech-light': { semTheme: 'minimal-tech-light', dataTheme: 'light', colorScheme: 'light', css: ['minimal-tech-light.css'] },
  'nocturne-console': { semTheme: 'nocturne-console', dataTheme: 'dark', colorScheme: 'dark', css: ['nocturne-console.css'] },
  newsprint: { semTheme: 'newsprint', dataTheme: 'light', colorScheme: 'light', css: ['newsprint.css'] },
  'organic-warm': { semTheme: 'organic-warm', dataTheme: 'light', colorScheme: 'light', css: ['organic-warm.css'] },
  'editorial-settings': { semTheme: 'editorial-settings', dataTheme: 'light', colorScheme: 'light', css: ['editorial-settings.css'] },
};

export async function openCase(context, pages, key, { theme = THEMES.default } = {}) {
  const page = await context.newPage();
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(pages[key]);
  // single-form fixtures carry the inlined bundle on disk (see writeFixtures);
  // injecting again here would register everything twice.
  if (theme.css.length) {
    await page.evaluate((cssName) => {
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = `../../../app/backend/priv/static/semtext/latest/themes/${cssName}`;
      document.head.appendChild(l);
    }, theme.css[0]);
    // the appended link loads async — measuring computed styles before it
    // applies races (a theme cell then fails on stale default styling)
    await page.waitForFunction(
      (name) => [...document.styleSheets].some((s) => (s.href || '').includes(name)),
      theme.css[0],
      { timeout: 4000 },
    );
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  }
  await page.evaluate((t) => {
    document.documentElement.removeAttribute('data-sem-theme');
    if (t.semTheme) document.documentElement.setAttribute('data-sem-theme', t.semTheme);
    document.documentElement.setAttribute('data-theme', t.dataTheme);
  }, theme);
  await page.emulateMedia({ colorScheme: theme.colorScheme });
  await page.waitForFunction(() => {
    const q = document.querySelector('sem-open-questions');
    return q && q.querySelector('textarea');
  }, null, { timeout: 8000 });
  return page;
}
