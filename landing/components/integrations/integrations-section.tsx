import IntegrationsBody from "./integrations-body";

// "Supercharge with add-ons" — the integrations section. Placement is
// deliberate: between Surface and Scope (user note, wave 2).
export default function IntegrationsSection() {
  return (
    <section
      id="add-ons"
      aria-labelledby="add-ons-h"
      className="border-b border-white/10 px-4 py-14 sm:px-6 sm:py-20"
    >
      <div className="mx-auto max-w-docs">
        <div className="max-w-2xl">
          <p className="font-mono text-xs uppercase tracking-[0.22em] text-violet-soft">
            Integrations
          </p>
          <h2
            id="add-ons-h"
            className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
          >
            Supercharge with add-ons.
          </h2>
          <p className="mt-3 leading-relaxed text-ink-mute">
            Six products in the portfolio are slated to speak SemText: one
            embed block each, and their documents gain the same readers this
            page describes. Every integration below is planned until its real
            hookup ships — the snippets show the shape of the embed, with
            placeholder CDN URLs and demo tokens, nothing live.
          </p>
        </div>
        <IntegrationsBody />
      </div>
    </section>
  );
}
