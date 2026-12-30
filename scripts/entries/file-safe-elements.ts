/**
 * file-safe element set (SEMTEX-085 item 6).
 *
 * Local pages opened as file:// — the relative-<script-src> form and the
 * single-file dist/semtext.js form — cannot load the manifest+chunk graph
 * (Chromium blocks module import and fetch under file://), so the agent-kit
 * element families shipped as lazy chunks never register there. Importing
 * these modules registers their tags synchronously at load:
 *
 *   sem-open-questions, sem-open-question  (sem-open-questions.ts:138,144)
 *   sem-view-menu                          (sem-view-menu.ts:265)
 *
 * SemElement.register is idempotent (skips already-defined tags), so pages
 * that also load the chunk graph (https) do not double-define.
 */
import '../../npl-enhanced-content/src/lit/sem-open-questions.js';
import '../../npl-enhanced-content/src/lit/sem-view-menu.js';
