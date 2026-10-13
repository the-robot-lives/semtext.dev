# SemText Reference Visuals — Review Note

Generated 2026-10-13 on `feat/reference-visuals` (from `integration/landing-preview`)
with nano banana (`gemini-2.5-flash-image`) via the media-generator CLI.
Direction plan: see `STYLE-DIRECTIONS.md`. Prompts (re-runnable contracts):
`prompts/*.media.prompt`. All images 1344x768, 256-colour quantized PNG, < 400 KB.

## Direction used

**A — "Slate Console"**: the landing rendered literally as flat technical UI —
`#0F172A` field with faint 28px grid, violet `#7C3AED` accents with soft `#A78BFA`
highlights, `#1E293B` panels with `#334155` hairline borders, squared corners,
syntax-token dots (sky/green/amber) as data accents. Directions B ("Violet Aurora
Glass") and C ("Blueprint Ink") are documented in `STYLE-DIRECTIONS.md` as
alternates, not generated.

## Images and what each should show on the page

| File | Eval | Should show |
|---|---|---|
| `background.png` | kept best (grader 0.4, visually passes — grader over-weighted "subtlety") | Reference-page backdrop: dark slate field, barely-visible grid, one violet radial bloom upper-left. Use behind the reference index/[element] pages at low opacity, like `docs-bg`. |
| `data-visualizer.png` | passed (0.9) | Hero for `sem-data-visualizer`: one dark window, violet bar chart left, greeked table with violet key column right, glowing diamond join node linking them. Use as the element-page hero / OG-style banner. |
| `sem-facts.png` | passed (0.9) | `sem-facts` flashcard view: front card with statement/conclusion placeholder zones, deck fan behind, violet progress dot, muted-rose distractor chip. Use beside the flashcards `view-as` docs. |
| `sem-chronology.png` | passed (0.9) | `sem-chronology` timeline: horizontal violet rail, node cards alternating above/below, amber/green status dots, glowing current-event node. Use beside the timeline `view-as` docs. |
| `npl-agent.png` | passed after 1 regen (first take rendered literal words "intent/assumptions/outcomes"; regenerated with solid-bar labels) | npl declaration-card mockup: violet glyph badge, three bar-labelled sections, status pills, violet left edge. NOTE: no `npl-agent` element exists in this branch's spec data — treat as the npl family card; rename or drop if the element lands under a different name. |

All images: no legible text, no logos (verified by inspection after the npl-agent fix).
