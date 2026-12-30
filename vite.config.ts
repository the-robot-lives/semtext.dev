/// <reference types="vitest/config" />
import { defineConfig } from 'vite';

/**
 * Shared dev/preview config. The BUILD does not go through this file.
 *
 * This package emits three independent IIFE artifacts (semtext.js,
 * semtext-fallback.js, semtext-extract.js) and `build.lib` with `formats: ['iife']`
 * accepts a single entry, so `npm run build` drives the Vite JS API from
 * scripts/build.mjs instead. Build options live there, next to the size
 * budgets they are checked against.
 *
 * `vite preview` serves `dist/` as the web root, which is why the cypress
 * baseUrl resolves `/demo/index.html` to `dist/demo/index.html` — the BUILT
 * page, not the marker source in `demo/`.
 */
export default defineConfig({
  build: { outDir: 'dist', target: 'es2022' },
  server: { port: 5173 },
  preview: { port: 4173 },
  // Unit tier (vitest). Coverage is measured over the whole shipped source
  // tree, not just the files the unit specs happen to import, so the number
  // is honest: most of src/ is exercised only by the cypress e2e suite, which
  // is not instrumented. The threshold is a ratchet (unit line % minus 5,
  // floored) — raise it as unit coverage grows; see docs/TEST-HEALTH.md.
  test: {
    // unit tier + display tier (real-Chrome layout checks; self-skips when
    // no Chrome is available, so headless CI without a browser stays green)
    include: ['test/unit/**/*.test.{ts,mjs,js}', 'test/display/**/*.test.{ts,mjs,js}'],
    coverage: {
      provider: 'v8',
      include: ['src/**', 'scripts/**', 'bin/**'],
      // Hand-run bundle-sync tooling relocated from web/scripts/ when web/
      // was retired (2026-11-11). It was never in the measured surface
      // (web/ is not included above) and has no unit specs — keep it out so
      // the relocation does not dilute the coverage ratchet.
      exclude: [
        'scripts/sync-bundles.mjs',
        'scripts/build-bundle-map.mjs',
        'scripts/gen-build-info.mjs',
      ],
      reporter: ['text-summary', 'html', 'json-summary'],
      reportsDirectory: 'coverage',
      thresholds: { lines: 16 }
    }
  }
});
