"use client";

import { useEffect, useRef, useState } from "react";
import { CodeLines, CopySaveButtons } from "@/components/code-viewer";
import { InlineMd } from "@/components/inline-md";
import type { RenderKind } from "@/data/reference-content";

/*
 * The /reference example box (ExampleBox, below) and the runtimes its
 * Render view boots. Controls are revealed only after hydration — with no
 * JavaScript the buttons are not in the DOM at all, so the static export
 * stays zero-JS safe and shows the highlighted source.
 *
 * Render lazy-loads the element's runtime chunk (bootElementRuntime): the
 * vocabulary stylesheet the layout does not carry, plus the fallback
 * bundle copied verbatim into public/semtext/ — loaded ONCE on the first
 * Render, then THIS pane is enhanced, never the document (a document pass
 * would wire every hidden example pane and mutate panes React is still
 * hydrating). Hydration can still reset the pane around boot (the hazard
 * the hero window documents), so wiring is re-checked on a short
 * schedule; each re-check is a no-op once the pane's elements carry the
 * bundle's tier markers.
 */

/*
 * The fallback bundle's pane-scoped surface. Window["SemTextFallback"] is
 * declared elsewhere with the bare enhance() shape, so read it through a
 * local view of the full export set instead of re-augmenting the global.
 */
type EnhanceFn = (root: Document | HTMLElement) => void;
interface FallbackBundle {
  enhance: EnhanceFn;
  enhanceSource?: EnhanceFn;
  enhanceAttrs?: EnhanceFn;
  enhanceFacts?: EnhanceFn;
  enhanceDetails?: EnhanceFn;
  enhanceNote?: EnhanceFn;
  enhanceProperties?: EnhanceFn;
  enhanceViews?: EnhanceFn;
  enhanceReveal?: EnhanceFn;
  enhanceProgress?: EnhanceFn;
}

function fallbackBundle(): FallbackBundle | null {
  const fb = (window as unknown as { SemTextFallback?: FallbackBundle })
    .SemTextFallback;
  return fb && typeof fb.enhance === "function" ? fb : null;
}

const THEME_CSS = [
  "/semtext/themes/_vocabulary.css",
  "/semtext/themes/minimal-tech-light.css",
];

/*
 * The element runtime chunk, loaded once per page on the first Render:
 * the vocabulary stylesheets plus the fallback bundle copied verbatim
 * into public/semtext/ (VERSION.md). __semJsOff keeps the bundle from
 * auto-wiring the DOCUMENT on injection — a document pass would enhance
 * every hidden example pane at once (and mutate panes React is still
 * hydrating); wiring is explicit and pane-scoped below instead.
 */
let bootPromise: Promise<void> | null = null;
function bootElementRuntime(): Promise<void> {
  if (!bootPromise) {
    bootPromise = (async () => {
      for (const href of THEME_CSS) {
        if (document.querySelector(`link[href="${href}"]`)) continue;
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = href;
        document.head.appendChild(link);
      }
      if (!window.SemTextFallback) {
        window.__semJsOff = true;
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "/semtext/semtext-fallback.js";
          script.onload = () => resolve();
          script.onerror = () =>
            reject(new Error("semtext-fallback.js failed to load"));
          document.head.appendChild(script);
        });
      }
    })();
  }
  return bootPromise;
}

/*
 * K()'s handler chain, minus the two document-scoped passes:
 * enhanceAudience always re-collects sem-audiences profiles across the
 * WHOLE document (two example panes here carry the same profile ids, so
 * each call would log duplicate-id warnings), and enhanceTarget no-ops
 * for non-document roots anyway. Falls back to enhance() if the bundle
 * ever stops exporting the split.
 */
const PANE_HANDLERS = [
  "enhanceSource",
  "enhanceAttrs",
  "enhanceFacts",
  "enhanceDetails",
  "enhanceNote",
  "enhanceProperties",
  "enhanceViews",
  "enhanceReveal",
  "enhanceProgress",
] as const;

function wirePane(pane: HTMLDivElement | null) {
  const fb = fallbackBundle();
  if (!pane || !fb) return;
  if (pane.querySelector("[data-sem-fallback], [data-sem-upgraded]")) return;
  if (PANE_HANDLERS.every((h) => typeof fb[h] === "function")) {
    for (const h of PANE_HANDLERS) fb[h]!(pane);
  } else {
    fb.enhance(pane);
  }
}

/* The landing's view-control pills. */
function pillClasses(active: boolean) {
  return [
    "inline-flex min-h-7 cursor-pointer items-center rounded-full border px-3 py-1",
    "font-mono text-[0.68rem] uppercase tracking-[0.14em] transition-colors",
    active
      ? "border-violet bg-violet text-white"
      : "border-code-border text-code-gray hover:border-violet-soft hover:text-ink",
  ].join(" ");
}

/*
 * The data visualizer's runtime: the reading bundle the /dataviz/ showcase
 * serves (public/dataviz/VERSION.md) plus its vocabulary sheet. Loaded once
 * per page with __semJsOff set, so it never auto-wires the document; each
 * Render pane is enhanced explicitly through SemTextReading.enhanceData.
 */
interface ReadingBundle {
  enhanceData?: (root: Document | HTMLElement) => void;
  enhanceDataVisualizerElement?: (el: Element) => void;
}

let readingPromise: Promise<void> | null = null;
function bootDataViz(): Promise<void> {
  if (!readingPromise) {
    readingPromise = (async () => {
      const href = "/dataviz/vocabulary.css";
      if (!document.querySelector(`link[href="${href}"]`)) {
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = href;
        document.head.appendChild(link);
      }
      if (!(window as unknown as { SemTextReading?: unknown }).SemTextReading) {
        window.__semJsOff = true;
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "/dataviz/semtext-reading.js";
          script.onload = () => resolve();
          script.onerror = () =>
            reject(new Error("semtext-reading.js failed to load"));
          document.head.appendChild(script);
        });
      }
    })();
  }
  return readingPromise;
}

function wireDataViz(pane: HTMLDivElement | null) {
  const rb = (window as unknown as { SemTextReading?: ReadingBundle })
    .SemTextReading;
  if (!pane || !rb) return;
  const pending = Array.from(
    pane.querySelectorAll("sem-data-visualizer"),
  ).filter((el) => !el.hasAttribute("data-sem-tools")); // the bundle's wired marker
  if (pending.length === 0) return;
  if (typeof rb.enhanceDataVisualizerElement === "function") {
    for (const el of pending) rb.enhanceDataVisualizerElement(el);
  } else if (typeof rb.enhanceData === "function") {
    rb.enhanceData(pane);
  }
}

/*
 * One example box on a /reference element page: a title, a one-line
 * caption, the authored source in a line-numbered code view, and — once
 * script runs — Copy and Save on the box itself plus a Render / Source
 * toggle where the element renders.
 *
 * Zero-JS: the static export carries the title, the caption and the
 * highlighted source; the toggle and both buttons are not in the DOM at all
 * (they need script), and the render pane stays hidden.
 *
 * Copy and Save always address `code` — the authored source — in both
 * views, never the rendered DOM.
 *
 * Render kinds:
 *   semtext  the fallback bundle (bootElementRuntime / wirePane above)
 *   dataviz  the reading bundle (bootDataViz / wireDataViz)
 *   npl      pure CSS — the site's preview styles for the npl-* display
 *            components (globals.css, .ref-npl); the npl Lit components
 *            are not shipped on this site, and the caption says so.
 */
export function ExampleBox({
  id,
  title,
  caption,
  code,
  filename,
  mimeType = "text/html",
  render,
  renderHtml,
  compact = false,
}: {
  id: string;
  title: string;
  caption: string;
  code: string;
  filename: string;
  mimeType?: string;
  render: RenderKind;
  renderHtml?: string;
  compact?: boolean;
}) {
  const renderable = render === "semtext" || render === "dataviz" || render === "npl";
  const [js, setJs] = useState(false);
  const [view, setView] = useState<"source" | "render">("source");
  const paneRef = useRef<HTMLDivElement>(null);

  function show(next: "source" | "render") {
    setView(next);
    if (next !== "render") return;
    if (render === "semtext") {
      bootElementRuntime()
        .then(() => {
          wirePane(paneRef.current);
          for (const ms of [150, 500, 1200]) setTimeout(() => wirePane(paneRef.current), ms);
        })
        .catch(() => {
          // Without the bundle the pane still shows every element.
        });
    } else if (render === "dataviz") {
      bootDataViz()
        .then(() => {
          wireDataViz(paneRef.current);
          for (const ms of [150, 500, 1200]) setTimeout(() => wireDataViz(paneRef.current), ms);
        })
        .catch(() => {
          // Without the bundle the sources read as pre-wrapped text.
        });
    }
  }

  // After hydration: reveal the controls and open on the rendered view —
  // the visual answer first; Source is one click away.
  useEffect(() => {
    setJs(true);
    if (renderable) show("render");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const headingId = `${id}-title`;
  const paneClass =
    render === "npl"
      ? "ref-npl ref-render-pane"
      : render === "dataviz"
        ? "g-sem ref-render-pane ref-dv-pane"
        : "g-sem ref-render-pane";

  return (
    <figure
      id={id}
      className={`ref-box${compact ? " is-compact" : ""}`}
      aria-labelledby={headingId}
      data-view={view}
    >
      <figcaption className="ref-box-head">
        <span className="min-w-0 flex-1">
          <span id={headingId} className="ref-box-title">
            {title}
          </span>
          <span className="ref-box-caption">
            <InlineMd text={caption} />
          </span>
        </span>
      </figcaption>
      <div className="code-chrome ref-box-chrome">
        <span className="dot live" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate">
          {filename}
          {view === "render" ? " · rendered" : ""}
        </span>
        {js && renderable ? (
          <span className="flex items-center gap-1.5" role="group" aria-label="View">
            <button
              type="button"
              onClick={() => show("render")}
              aria-pressed={view === "render"}
              className={pillClasses(view === "render")}
            >
              Render
            </button>
            <button
              type="button"
              onClick={() => show("source")}
              aria-pressed={view === "source"}
              className={pillClasses(view === "source")}
            >
              Source
            </button>
          </span>
        ) : null}
        {js ? (
          <span className="ref-box-actions">
            <CopySaveButtons
              code={code}
              filename={filename}
              mimeType={mimeType}
              buttonClassName="ref-action"
            />
          </span>
        ) : null}
      </div>
      <div className="ref-box-body" hidden={view !== "source"}>
        <CodeLines code={code} />
      </div>
      {renderable ? (
        <div className="ref-box-body ref-box-render" hidden={view !== "render"}>
          {render === "npl" ? (
            <p className="ref-preview-note">
              Preview styling — the npl-* Lit components are not shipped on
              this site; Copy and Save give you the authored markup.
            </p>
          ) : null}
          <div
            ref={paneRef}
            data-sem-theme="minimal-tech-light"
            data-color-mode="dark"
            className={paneClass}
            dangerouslySetInnerHTML={{ __html: renderHtml ?? code }}
          />
        </div>
      ) : null}
    </figure>
  );
}
