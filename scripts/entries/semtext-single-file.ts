/**
 * dist/semtext.js entry — the spec core PLUS the file-safe element set
 * (SEMTEX-085 item 6). The single-file page form (a page inlining this
 * bundle) must register sem-open-question(s) and sem-view-menu without
 * any chunk fetch, so the wrapper adds their modules to the artifact.
 *
 * The npm module surface (src/index.ts) stays unchanged; this wrapper
 * feeds only the dist/semtext.js build artifact.
 */
export * from '../../src/index.js';
import './file-safe-elements.js';
