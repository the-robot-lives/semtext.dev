# SemText Reference Pages — Visual Direction Plan

Derived from the landing theme on `integration/landing-preview` (`web/app/globals.css`,
`web/tailwind.config.ts`, `web/components/hero-window.tsx`). All directions stay on the
existing brand tokens — no new colours.

**Shared theme tokens (all directions):**

| Token | Value |
|---|---|
| bg | `#0F172A` (slate navy) |
| panel | `#1E293B` · code surface `#0B1220` |
| hairline | `#334155` |
| accent | `#7C3AED` violet · soft `#A78BFA` · dim `#5B21B6` |
| text | `#E2E8F0` ink · `#94A3B8` mute |
| data accents (syntax tokens) | sky `#7DD3FC` · green `#86EFAC` · amber `#FCD34D` · rose `#FDA4AF` |
| background motif | 28px hairline grid at ~5% slate + violet radial bloom, upper-left |
| shape | squared corners, hairline borders, deep soft shadow (`0 24px 80px`) |
| type feel | system sans body, mono uppercase micro-labels in soft violet |

---

## Direction A — "Slate Console" (SELECTED for generation)

The landing rendered literally, as flat technical UI illustration. Dark slate field with
the faint 28px grid and the violet radial bloom exactly as `docs-bg` draws them. Panels
are flat `#1E293B` surfaces with `#334155` hairline borders and squared corners; window
mockups carry a minimal chrome bar with pill toggles like `hero-window.tsx`. Accent use
is restrained: violet only for the interactive/join/highlight elements, syntax-token
colours only as small data accents. No gloss, no glass, no 3D — the mockups should read
as screenshots of the site's own design language.

## Direction B — "Violet Aurora Glass"

Same tokens, more atmosphere. Panels become frosted dark glass with the landing's violet
glow shadow (`0 0 0 1px rgba(124,58,237,.35)` rim + wide soft violet bloom) so cards
appear to float over the grid; the radial violet light is strengthened and layered.
Deeper gradients, cinematic rim lighting, slight vertical light falloff. Still strictly
slate + violet — depth, not new hue. Risk: reads less like the flat landing, more
"startup hero art".

## Direction C — "Blueprint Ink"

Diagrammatic treatment. The grid is promoted to a visible drafting surface on `#0B1220`;
components are drawn as violet-soft wireframe outlines with annotation leader lines,
measurement ticks and node dots, like a spec blueprint. Fills are nearly absent; violet
marks interactive elements; sky/green/amber appear only as tiny status dots. Most
distinctive and most "reference-doc", but the least representative of how the pages
actually render.

---

Generation uses **Direction A** (first direction), rendered with nano banana
(`gemini-2.5-flash-image`). Prompt files: `prompts/*.media.prompt`.
