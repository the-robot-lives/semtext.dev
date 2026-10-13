"use client";

import { useEffect, useState } from "react";
import { CodeViewer, CopySaveButtons } from "@/components/code-viewer";

/*
 * The sem-shell example card on /reference/sem-shell/ — the other example
 * cards' Source / Render control (same pills, same chrome, Source the
 * default) with a Render view that is a LIVE shell: the pane holds the
 * authored <sem-shell script='…'> markup verbatim, and the shell bundle
 * (public/semtext/semtext-js-shell.js, global SemTextShell; both terminal
 * tags self-register on load) upgrades it, so the scripted playback runs
 * exactly what the Source view shows.
 *
 * The bundle loads on the first Render only — never at page load, and
 * never a document-wide pass (the element upgrades itself through
 * customElements; there is no enhance() to scope). Its stylesheets ride
 * the same channel as the other rendered views: the vocabulary and theme
 * files the layout's other examples use, plus the shell's own rules
 * (semtext-js-shell.css), deduped by href. A failed load leaves the Source
 * view as the whole example.
 *
 * Zero-JS: the Render pane is hidden and the controls are not in the DOM
 * at all — the static export shows the highlighted source, like the other
 * example cards.
 */

const SHELL_JS = "/semtext/semtext-js-shell.js";
const SHELL_CSS = [
  "/semtext/themes/_vocabulary.css",
  "/semtext/themes/minimal-tech-light.css",
  "/semtext/semtext-js-shell.css",
];

let shellPromise: Promise<void> | null = null;
function bootShellRuntime(): Promise<void> {
  if (!shellPromise) {
    shellPromise = (async () => {
      for (const href of SHELL_CSS) {
        if (document.querySelector(`link[href="${href}"]`)) continue;
        const link = document.createElement("link");
        link.rel = "stylesheet";
        link.href = href;
        document.head.appendChild(link);
      }
      await new Promise<void>((resolve, reject) => {
        const script = document.createElement("script");
        script.src = SHELL_JS;
        script.onload = () => resolve();
        script.onerror = () =>
          reject(new Error("semtext-js-shell.js failed to load"));
        document.head.appendChild(script);
      });
    })();
  }
  return shellPromise;
}

/* The landing's view-control pills (the other example cards' classes). */
function pillClasses(active: boolean) {
  return [
    "inline-flex min-h-7 cursor-pointer items-center rounded-full border px-3 py-1",
    "font-mono text-[0.68rem] uppercase tracking-[0.14em] transition-colors",
    active
      ? "border-violet bg-violet text-white"
      : "border-code-border text-code-gray hover:border-violet-soft hover:text-ink",
  ].join(" ");
}

export function SemShellExample({
  name,
  code,
}: {
  name: string;
  /** The authored example, verbatim — the Source view and the copy target. */
  code: string;
}) {
  const [js, setJs] = useState(false);
  const [view, setView] = useState<"source" | "render">("source");

  useEffect(() => setJs(true), []);

  function show(next: "source" | "render") {
    setView(next);
    if (next !== "render") return;
    bootShellRuntime().catch(() => {
      // Without the bundle the authored markup stays an unknown element:
      // the Source view remains the whole example, nothing else changes.
    });
  }

  const toggle =
    js && (
      <span className="ml-2 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => show("source")}
          aria-pressed={view === "source"}
          className={pillClasses(view === "source")}
        >
          Source
        </button>
        <button
          type="button"
          onClick={() => show("render")}
          aria-pressed={view === "render"}
          className={pillClasses(view === "render")}
        >
          Render
        </button>
      </span>
    );

  return (
    <div className="max-w-3xl">
      <div hidden={view !== "source"}>
        <CodeViewer
          code={code}
          filename={`${name}.html`}
          caption="authored example"
          label={`Authored ${name} example`}
          actions={toggle}
        />
      </div>
      {/* The live pane: the authored markup verbatim — the bundle's
          customElements.define upgrades it in place, so the script the
          Source view shows is the script that plays. data-sem-theme /
          data-color-mode key the theme tokens the shell rules read. */}
      <figure
        className="code-window mt-8"
        aria-label={`${name} rendered`}
        hidden={view !== "render"}
      >
        <div className="code-chrome">
          <span className="dot live" aria-hidden="true" />
          <span className="flex-1">{name}.html · rendered</span>
          {toggle}
          {js && <CopySaveButtons code={code} filename={`${name}.html`} />}
        </div>
        <div
          data-sem-theme="minimal-tech-light"
          data-color-mode="dark"
          className="px-4 py-4 sm:px-5"
          dangerouslySetInnerHTML={{ __html: code }}
        />
      </figure>
    </div>
  );
}
