"use client";

// Interactive layer for the "Supercharge with add-ons" section.
//
// Zero-JS contract: the first render (what the static export ships and what a
// no-JS browser sees) is a plain list — name, tagline and description per
// integration, each marked planned. The modal, the tab bar and the code
// shells render only after hydration, so they are absent without JavaScript.
import { useCallback, useEffect, useRef, useState } from "react";
import {
  INTEGRATIONS,
  semIntegrationsSnippet,
  type Integration,
} from "./config";

// React 19 JSX typing for the locally defined Lit element.
declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "sem-integration-preview": React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement>,
        HTMLElement
      > & {
        name?: string;
        site?: string;
        tagline?: string;
        status?: string;
      };
    }
  }
}

function PlannedBadge() {
  return (
    <span className="rounded-full border border-amber-400/40 px-2 py-0.5 font-mono text-[0.62rem] uppercase tracking-[0.14em] text-amber-300">
      planned
    </span>
  );
}

function ListBody({
  integrations,
  onSelect,
}: {
  integrations: Integration[];
  onSelect?: (i: Integration) => void;
}) {
  return (
    <ul className="mt-8 flex flex-col gap-3">
      {integrations.map((i) => {
        const body = (
          <>
            <span className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-ink">{i.name}</span>
              <PlannedBadge />
            </span>
            <span className="mt-1 block text-sm text-violet-soft">
              {i.tagline}
            </span>
            <span className="mt-1.5 block text-sm leading-relaxed text-ink-mute">
              {i.description}
            </span>
          </>
        );
        return (
          <li
            key={i.id}
            className="rounded-xl border border-code-border bg-slateink-lift"
          >
            {onSelect ? (
              <button
                type="button"
                onClick={() => onSelect(i)}
                aria-haspopup="dialog"
                className="block w-full cursor-pointer p-4 text-left hover:border-violet-soft"
              >
                {body}
                <span className="mt-2 block font-mono text-xs text-ink-faint">
                  details ›
                </span>
              </button>
            ) : (
              <div className="p-4">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export default function IntegrationsBody() {
  const [mounted, setMounted] = useState(false);
  const [previewReady, setPreviewReady] = useState(false);
  const [activeId, setActiveId] = useState(INTEGRATIONS[0].id);
  const [selected, setSelected] = useState<Integration | null>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // The live tab is a real Lit component; load its module client-side only,
  // after mount, so the static export never evaluates it.
  useEffect(() => {
    let alive = true;
    import("./sem-integration-preview")
      .then(() => {
        if (alive) setPreviewReady(true);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const closeModal = useCallback(() => {
    setSelected(null);
    openerRef.current?.focus();
    openerRef.current = null;
  }, []);

  useEffect(() => {
    if (!selected) return;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeModal();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [selected, closeModal]);

  if (!mounted) {
    // Static export + no-JS: the plain list is the whole section body.
    return <ListBody integrations={INTEGRATIONS} />;
  }

  const active = INTEGRATIONS.find((i) => i.id === activeId) ?? INTEGRATIONS[0];

  return (
    <>
      <ListBody integrations={INTEGRATIONS} onSelect={(i) => {
        openerRef.current = document.activeElement as HTMLButtonElement | null;
        setSelected(i);
      }} />

      {/* One tab per plugin; the two shells below follow the selection. */}
      <div
        role="tablist"
        aria-label="Integration plugins"
        className="mt-12 flex flex-wrap gap-2"
      >
        {INTEGRATIONS.map((i) => (
          <button
            key={i.id}
            type="button"
            role="tab"
            id={`addon-tab-${i.id}`}
            aria-selected={i.id === activeId}
            aria-controls="addon-panel-code addon-panel-live"
            onClick={() => setActiveId(i.id)}
            className={`inline-flex min-h-11 cursor-pointer items-center border px-4 py-2 font-mono text-sm ${
              i.id === activeId
                ? "border-violet-soft bg-violet/10 text-ink"
                : "border-code-border text-ink hover:border-violet-soft"
            }`}
          >
            {i.name}
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-6 lg:grid-cols-2">
        <figure
          id="addon-panel-code"
          role="tabpanel"
          aria-labelledby={`addon-tab-${activeId}`}
          className="code-window"
          aria-label={`${active.name} embed snippet`}
        >
          <div className="code-chrome">
            <span className="dot live" aria-hidden="true" />
            <span>{active.site} · the embed, as you would write it</span>
          </div>
          <pre>
            <code>{semIntegrationsSnippet(active)}</code>
          </pre>
        </figure>

        <figure
          id="addon-panel-live"
          role="tabpanel"
          aria-labelledby={`addon-tab-${activeId}`}
          className="code-window"
          aria-label={`${active.name} live preview`}
        >
          <div className="code-chrome">
            <span className="dot live" aria-hidden="true" />
            <span>{active.site} · live, rendered by Lit</span>
          </div>
          <div className="min-h-24 p-4">
            {previewReady ? (
              <sem-integration-preview
                name={active.name}
                site={active.site}
                tagline={active.tagline}
                status={active.status}
              />
            ) : (
              <p className="font-mono text-xs text-ink-faint">
                loading Lit preview…
              </p>
            )}
            <p className="mt-3 font-mono text-[0.68rem] leading-relaxed text-ink-faint">
              local Lit render · the production bundle stays a planned fetch
              from <span className="text-violet-soft">{active.cdnUrl}</span>
            </p>
          </div>
        </figure>
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={closeModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="addon-modal-h"
            className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-xl border border-code-border bg-slateink p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="font-mono text-[0.68rem] uppercase tracking-[0.18em] text-ink-faint">
                  integration · {selected.site}
                </p>
                <h3
                  id="addon-modal-h"
                  className="mt-1.5 text-xl font-semibold tracking-tight text-ink"
                >
                  {selected.name}
                </h3>
              </div>
              <button
                ref={closeRef}
                type="button"
                onClick={closeModal}
                className="inline-flex min-h-9 cursor-pointer items-center border border-code-border px-3 font-mono text-xs text-ink hover:border-violet-soft"
              >
                close · esc
              </button>
            </div>

            <p className="mt-3 text-sm text-violet-soft">{selected.tagline}</p>
            <p className="mt-2 text-sm leading-relaxed text-ink-mute">
              {selected.description}
            </p>

            <p className="mt-4">
              <PlannedBadge />
              <span className="ml-2 text-xs text-ink-faint">
                not wired up yet — the embed below is the planned hookup, with
                a placeholder CDN URL and a demo token
              </span>
            </p>

            <pre className="mt-3 overflow-x-auto rounded-xl border border-code-border bg-code p-4 font-mono text-[0.72rem] leading-relaxed text-ink-mute">
              <code>{semIntegrationsSnippet(selected)}</code>
            </pre>

            <p className="mt-3 text-xs leading-relaxed text-ink-faint">
              <a
                href={selected.url}
                className="text-violet-soft underline-offset-4 hover:underline"
              >
                {selected.site}
              </a>{" "}
              is its own product; this section only describes the planned
              SemText integration.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
