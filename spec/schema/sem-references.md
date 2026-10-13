# Schema — `sem-references` / `sem-reference`

Contract per conventions.md v0.6 §2 (bare boolean modifiers) and
Appendix A. BDD source of truth for `test/e2e/sem-references.cy.js`.
Changes here precede spec changes precede code.

This document **extends** the v0.5 element; it does not replace it. The
numbered bibliography is the default mode and stays byte-compatible: a
`sem-references` with no display mode and plain text entries renders,
behaves and extracts exactly as v0.5 defined. Everything below is additive
and switches on authored markup that v0.5 documents did not carry
(open/closed principle — no new element, no rename).

Two independent layers, one element:

1. **Rich children** on a `sem-reference` — `name`, `link`,
   `<description concise>`, `<description comprehensive>`, `<note>` — give
   an entry the fields a card needs. They are content, not mode: they
   render readably with every tier and in every mode, and they mint fields
   with no mode set.
2. **Display modes** on the container — the bare boolean modifiers
   `inline` and `modal` — choose the interactive surface those fields are
   shown through. Neither set: the v0.5 numbered bibliography, unchanged.

## Scope semantics

A numbered list of works or notes the prose cites. Each `sem-reference` is
one citable entry with an `id`; **inline citations are plain anchors**
(`<a href="#r1">`) and mint nothing. The v0.5 element exists because a
reference needs fields a `<li>` cannot carry (`href`, `cite`) and because
backlinks and hover previews are reading affordances that need JS. The
extension exists because a work worth citing is often worth a *card*: a
short description for a tooltip, a long one for a modal, a note, a display
name and a labelled link — fields the prose line cannot hold without
becoming noise.

## Authoring form

Default (v0.5, unchanged):

```html
<p>Rotate refresh tokens per use<a href="#r-rfc">[1]</a>.</p>

<sem-references id="refs" kind="bibliography" role="list">
  <sem-reference id="r-rfc" role="listitem"
       href="https://www.rfc-editor.org/rfc/rfc6749" cite="RFC 6749">
    The OAuth 2.0 Authorization Framework, §10.4.
  </sem-reference>
  <sem-reference id="r-note" role="listitem">
    A footnote with no external target.
  </sem-reference>
</sem-references>
```

Rich card entries in a modal-mode container:

```html
<sem-references id="refs" modal role="list">
  <sem-reference id="r-rfc" role="listitem" name="RFC 6749"
       href="https://www.rfc-editor.org/rfc/rfc6749" link="rfc-editor.org"
       cite="RFC 6749">
    The OAuth 2.0 Authorization Framework.
    <description concise>OAuth 2.0: token-based authorization framework.</description>
    <description comprehensive>The OAuth 2.0 authorization framework
      enables a third-party application to obtain limited access to an
      HTTP service. §10.4 covers refresh-token rotation.</description>
    <note>Rotate refresh tokens per use (§10.4).</note>
  </sem-reference>
</sem-references>
```

Class-form alias (conventions Appendix A): `div.sem-references[data-kind]`,
modes as `data-inline` / `data-modal` ›
`div.sem-reference[id][data-href][data-cite][data-name][data-link]` ›
`span.sem-reference-description[data-concise]`,
`span.sem-reference-description[data-comprehensive]`,
`div.sem-reference-note`.
Parameters are read as `data-<name>` first, then bare `<name>`.

- `kind`: `footnotes` | `bibliography` (free token; these two get
  distinct styling). Optional; orthogonal to the display modes.
- Display modes (conventions §2 modifiers): `inline`, `modal`. Both set is
  an authoring error, warned once; **`modal` wins** — it is the superset
  surface. Neither set: the numbered bibliography behavior, unchanged.
- `sem-reference`:
  - `id` (required): the citation target.
  - `href` (optional): external location — the link target, as in v0.5.
  - `cite` (optional): short citation label (`RFC 6749`), as in v0.5.
  - `name` (optional): display title of the work — the card heading and
    the tooltip title. Absent ⇒ `cite`, else the ordinal number.
  - `link` (optional): human-facing label for the external link shown in
    the card. Absent ⇒ `cite`, else the `href` itself. `href` remains the
    target; `link` only names it.
  - Text directly in the element = the reference's prose (the v0.5
    description), still the fallback for both description surfaces.
- Rich part children (parts are not records — extraction §3 rule 2):
  - `<description concise>`: one-line description. The hover/focus
    tooltip shows it; it is the alt-text/summary surface.
  - `<description comprehensive>`: the long description. The modal card
    shows it when present, else falls back to `concise`, else the
    element's own prose.
  - `<note>`: an annotation rendered in a distinct display style (the
    table-like note view); in the modal it is a `sem-note`-styled note
    card.
  - A `<description>` with neither modifier is an authoring error, warned
    once, and is treated as `concise` (it then shows in both surfaces —
    the card falls back to concise). Two descriptions with the same
    modifier: first wins, warned. `<description comprehensive>` without a
    `concise` is legal — the tooltip then shows the element's own prose.
- Inline citation: any `<a href="#<reference-id>">` outside the references
  container, as in v0.5. Its text is the author's (`[1]`, `¹`, a name) —
  the vocabulary does not renumber authored citation text.

## Rendered form

### All tiers (CSS)

- Entries are numbered by CSS counter (`::before`), 1-based in DOM order.
- The `:target` entry is highlighted (deep-linking from a citation works
  with no script).
- `kind="bibliography"` uses a hanging indent; `kind="footnotes"` a
  compact list.
- Rich children are ordinary content in every tier and every mode: a
  reference with `name` renders it as the entry's title line; its
  descriptions and `<note>` render as visible, styled prose inside the
  entry. **Nothing is ever hidden by default** — the modes and the
  interactive tiers only re-surface content that is already readable.

### Fallback (reading bundle)

- Every citing anchor gets the runtime class `.sem-references-ref`; every
  cited reference gets `.sem-references-backlinks` (one `<a>` per citing
  anchor, `aria-label="Back to citation N"`); a reference with `data-href`
  gets `.sem-references-link` — all as in v0.5.
- **Default mode** — the v0.5 behavior exactly: hover / focus preview
  popover (`src/shared/popover.ts`) showing the reference's text; `Esc`
  closes; the anchor still navigates on click.
- **`inline` mode** — the popover is the concise surface: it shows
  `<description concise>` when authored, else the reference's text (v0.5
  behavior). `name`, when authored, titles the popover. Hover **and
  focus** open it (parity); `Esc` closes; `aria-describedby` points at it
  while shown; the anchor still navigates on click — the tooltip never
  replaces navigation.
- **`modal` mode** — activating a citing anchor (click or Enter) opens a
  reference card instead of navigating: `role="dialog"`, headed by the
  entry's `name` (else `cite`, else the ordinal), body =
  `<description comprehensive>` else `concise` else the reference's own
  prose, a `sem-note`-styled note card when a `<note>` is authored, and
  the external link labelled per `link`. The card closes on `Esc`, on its
  close button, or on activation of the same anchor again; focus returns
  to the invoking anchor. A direct `#id` deep link to a reference in a
  modal-mode container opens its card on load. Only one card is open at a
  time.
- The container carries `data-sem-fallback` once wired, in every mode.

### Upgraded (Lit `SemReferences`)

- Thin wrapper, as in v0.5: claims `data-sem-upgraded`, clears
  `data-sem-fallback`, then calls the bundle's enhance function once its
  `sem-reference` children exist. Idempotent per anchor and per
  reference. The modes are read by the shared enhance function, so both
  tiers implement them identically.

### JS-off

- Numbered list, `:target` highlight, no backlinks, no popover, no
  modal — and **nothing hidden**: every `name`, description, `<note>` and
  link renders inside its entry as ordinary readable content. A reference
  card's content is never only-in-the-modal; the modal is a viewing
  affordance over content the page already shows.
- Print: each reference with an `href` shows `(href)` after its text —
  inside the references block only, never at the citation — and the full
  entry content renders: name, descriptions, note.

## Events

None. The card and the popover are reading affordances, not integration
surface; no record or state depends on them.

## A11y contract

- `role="list"` / `role="listitem"` authored in markup, as in v0.5.
- Backlinks carry `aria-label="Back to citation N"` (v0.5).
- **Tooltip parity (default and `inline` modes):** the preview is
  `role="tooltip"`; while shown the citing anchor carries
  `aria-describedby` pointing at it; `Esc` dismisses; it opens on focus
  as well as hover, so keyboard users get the concise description too.
  The citation anchor remains an ordinary link: no preview replaces
  navigation.
- **Modal mode:** the card is `role="dialog"` with `aria-modal="true"`
  and `aria-labelledby` pointing at its name heading. On open, focus
  moves into the card (the close button); `Tab` cycles inside it while it
  is open; `Esc` and the close button close it and return focus to the
  invoking anchor. The invoking anchor carries `aria-haspopup="dialog"`
  while its container is in modal mode. Exactly one card is open at a
  time.
- `<note>` inside a modal is a styled region within the card — it inherits
  the card's labelling and never takes focus of its own unless it holds
  focusable content.

## Machine contract

- Container: `fields: {}`, `text: ""` — unchanged.
- `sem-reference` yields `fields: { href, cite, ordinal }` — attribute
  strings (`""` when absent) and the positional 1-based ordinal — with
  `text` = the reference prose. **This is the v0.5 record and it is
  unchanged** for any reference without rich children, in any mode.
- A reference **with** rich children carries the extra fields, each
  present only when authored (no empty placeholders — the house rule that
  keeps plain records byte-identical):
  - `name`, `link`: the attribute strings.
  - `concise`, `comprehensive`: the text of the matching
    `<description>` part, whitespace-normalised.
  - `note`: the text of the `<note>` part, whitespace-normalised.
- `text` = the reference's own prose when no description part is
  authored (v0.5, unchanged); otherwise the `comprehensive` text, else
  the `concise` text. `note` never enters `text` — it is an annotation
  with its own field, as a distractor is never a conclusion.
- The display modes are presentation: `inline` / `modal` are not
  extracted, are never rewritten at runtime, and change no record — the
  records of a references block are identical in the default, `inline`
  and `modal` modes, so `E(D)` is invariant across them and across
  every tier.
- `.sem-references-backlinks`, `.sem-references-link`, the popover and
  the modal card are chrome: skipped entirely. `.sem-references-ref` is a
  runtime class on an authored anchor and is ignored. The rich parts are
  fields of their owning record, never records of their own.
- Inline citations mint no record.
