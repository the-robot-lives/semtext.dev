import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { DocsShell } from "@/components/docs-shell";
import { ExampleBox } from "@/components/example-viewer";
import { ImageSlot } from "@/components/image-slot";
import { InlineMd } from "@/components/inline-md";
import { SemMdExample } from "@/components/sem-md-example";
import { REFERENCE_SEM_MD_RENDERED } from "@/components/sem-md-rendered";
import {
  examplesFor,
  isGlobalAttr,
  oneLiner,
  renderKind,
  splitDescription,
  variantsFor,
  type RefExample,
} from "@/data/reference-content";
import type { TagAttr, TagRecord } from "@/data/reference-glossary";
import {
  ALL_TAGS,
  GAP_MISSING,
  NPL_TAGS,
  SEM_TAGS,
  SPEC_VERSION,
  tagBySlug,
  tagHref,
  tagSlug,
} from "@/data/reference-tags";

export const dynamic = "force-static";

/*
 * One page per element, generated at build time from data/elements.json
 * plus the hand-authored supplement (data/reference-glossary.ts) and the
 * presentation layer (data/reference-content.ts).
 *
 * Explain first: a one-line plain-English summary, then what the element is
 * for, then the detail (options, children), the examples and variants as
 * copy/paste boxes, and the gotchas. The left column is THIS page's table
 * of contents (Summary, Options, Children, Examples, Variants, Notes) with
 * the element list folded below it. The page sits on the landing's own
 * background (body.docs-bg — the grid and accent glow) and tokens.
 *
 * Pure server render; the only client islands are the example boxes, which
 * degrade to title + caption + highlighted source without JavaScript.
 */

export function generateStaticParams() {
  return ALL_TAGS.map((t) => ({ element: tagSlug(t.name) }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ element: string }>;
}): Promise<Metadata> {
  const { element } = await params;
  const t = tagBySlug(element);
  if (!t) return {};
  return {
    title: `<${t.name}> — SemText reference`,
    description: oneLiner(t) || `SemText reference for the <${t.name}> element.`,
    alternates: { canonical: `https://semtext.dev/reference/${element}/` },
  };
}

const SECTIONS = [
  { id: "summary", label: "Summary" },
  { id: "options", label: "Options" },
  { id: "children", label: "Children" },
  { id: "examples", label: "Examples" },
  { id: "variants", label: "Variants" },
  { id: "notes", label: "Notes" },
] as const;

/*
 * Scroll-spy for the table of contents: marks the section in view. With
 * no JS the links still jump; only the highlight is missing.
 */
const TOC_SCRIPT = `(function(){
  if(!("IntersectionObserver" in window)){return;}
  var links=[].slice.call(document.querySelectorAll("[data-toc] a[href^='#']"));
  function mark(id){for(var i=0;i<links.length;i++){var on=links[i].getAttribute("href")==="#"+id;links[i].classList.toggle("is-active",on);if(on){links[i].setAttribute("aria-current","location");}else{links[i].removeAttribute("aria-current");}}}
  var io=new IntersectionObserver(function(es){
    var vis=es.filter(function(e){return e.isIntersecting;}).sort(function(a,b){return a.boundingClientRect.top-b.boundingClientRect.top;});
    if(vis.length){mark(vis[0].target.id);}
  },{rootMargin:"-15% 0px -70% 0px"});
  ${JSON.stringify(SECTIONS.map((s) => s.id))}.forEach(function(id){var el=document.getElementById(id);if(el){io.observe(el);}});
})();`;

export default async function ReferenceElementPage({
  params,
}: {
  params: Promise<{ element: string }>;
}) {
  const { element } = await params;
  const t = tagBySlug(element);
  if (!t) notFound();

  const examples = examplesFor(t);
  const variants = variantsFor(t);
  const options = t.attributes.filter((a) => !isGlobalAttr(a.description));
  const globals = t.attributes.filter((a) => isGlobalAttr(a.description));
  const counts: Record<string, number> = {
    options: options.length,
    children: t.children.length,
    examples: examples.filter((e) => !e.planned).length,
    variants: variants.length,
  };

  const sidebar = (
    <>
      <a href="/reference/" className="g-nav-link -ml-0.5 text-xs">
        ← All elements
      </a>
      <nav aria-label="On this page" data-toc className="mt-4">
        <p className="g-nav-title">On this page</p>
        <ul className="mt-1.5 flex flex-col" role="list">
          {SECTIONS.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="g-nav-link ref-toc-link">
                <span className="flex-1">{s.label}</span>
                {counts[s.id] !== undefined ? (
                  <span className="ref-toc-count">{counts[s.id]}</span>
                ) : null}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <nav aria-label="Elements" className="mt-7">
        {[
          { title: "SemText elements", tags: SEM_TAGS, fam: "sem" },
          { title: "NPL elements", tags: NPL_TAGS, fam: "npl" },
        ].map((g) => (
          <details key={g.title} className="ref-el-group" open={t.family === g.fam}>
            <summary className="g-nav-title cursor-pointer">
              {g.title} <span className="text-ink-faint">· {g.tags.length}</span>
            </summary>
            <ul className="mt-1.5 flex flex-col" role="list">
              {g.tags.map((tag) => (
                <li key={tag.name}>
                  <a
                    href={tagHref(tag.name)}
                    aria-current={tag.name === t.name ? "page" : undefined}
                    className={
                      "g-nav-link ref-el-link" +
                      (tag.name === t.name ? " is-active" : "")
                    }
                  >
                    {tag.name}
                  </a>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </nav>
    </>
  );

  return (
    <DocsShell active={`ref-${t.name}`} sidebar={sidebar}>
      <main id="main" className="ref-page">
        <Summary tag={t} counts={counts} />
        {/* Narrow screens have no sidebar: the TOC as a chip row. */}
        <nav aria-label="On this page" className="ref-toc-chips lg:hidden">
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`}>
              {s.label}
            </a>
          ))}
        </nav>
        <Options tag={t} options={options} globals={globals} />
        <Children tag={t} />
        <Examples tag={t} examples={examples} />
        <Variants tag={t} variants={variants} />
        <Notes tag={t} />
        <script defer dangerouslySetInnerHTML={{ __html: TOC_SCRIPT }} />
      </main>
    </DocsShell>
  );
}

/* ——————————————————————————— sections ——————————————————————————— */

function Section({
  id,
  title,
  lede,
  children,
}: {
  id: string;
  title: string;
  lede?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="ref-section">
      <h2 id={`${id}-h`} className="ref-h2">
        <a href={`#${id}`} className="ref-anchor" aria-hidden="true" tabIndex={-1}>
          #
        </a>
        {title}
      </h2>
      {lede ? <p className="ref-lede">{lede}</p> : null}
      {children}
    </section>
  );
}

function Summary({ tag: t, counts }: { tag: TagRecord; counts: Record<string, number> }) {
  const { whatFor } = splitDescription(t);
  const kind = renderKind(t);
  const family = t.family === "sem" ? "SemText" : "NPL";
  return (
    <section id="summary" aria-labelledby="summary-h" className="ref-hero">
      <div className="min-w-0 flex-1">
        <p className="g-eyebrow">
          Reference · {family} element
        </p>
        <h1 id="summary-h" className="mt-2 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          <code className="font-mono">&lt;{t.name}&gt;</code>
        </h1>
        <p className="ref-oneliner">
          <InlineMd text={oneLiner(t)} />
        </p>
        <h2 className="ref-kicker">What it&apos;s for</h2>
        <p className="ref-whatfor">
          <InlineMd text={whatFor} />
        </p>
        <ul className="ref-facts" role="list">
          <li>
            <span className={`ref-fam ref-fam-${t.family}`}>{family}</span>
          </li>
          <li>
            {counts.options} option{counts.options === 1 ? "" : "s"}
          </li>
          <li>
            {counts.children} child element{counts.children === 1 ? "" : "s"}
          </li>
          <li>{kind ? "renders in the browser" : "source only"}</li>
          {t.optionsIn ? (
            <li>
              part of{" "}
              <a href={tagHref(t.optionsIn)} className="ref-link">
                <code className="font-mono">&lt;{t.optionsIn}&gt;</code>
              </a>
            </li>
          ) : null}
        </ul>
      </div>
      <ImageSlot
        name={t.name}
        label={`Illustration of the ${t.name} element`}
        className="ref-hero-slot"
      >
        <span className="ref-slot-tag" aria-hidden="true">
          &lt;{t.name}&gt;
        </span>
      </ImageSlot>
    </section>
  );
}

function Options({
  tag: t,
  options,
  globals,
}: {
  tag: TagRecord;
  options: TagAttr[];
  globals: TagAttr[];
}) {
  const missing = GAP_MISSING.get(t.name) ?? [];
  return (
    <Section id="options" title="Options">
      {t.optionsIn ? (
        <p className="ref-lede">
          <code className="font-mono">&lt;{t.name}&gt;</code> is documented inside{" "}
          <a href={tagHref(t.optionsIn)} className="ref-link">
            <code className="font-mono">&lt;{t.optionsIn}&gt;</code>
          </a>
          &apos;s schema; the options below belong to that contract.
        </p>
      ) : null}
      {options.length > 0 ? (
        <div className="ref-table-wrap">
          <table className="ref-table">
            <thead>
              <tr>
                <th scope="col">Option</th>
                <th scope="col">Values · default</th>
                <th scope="col">What it does</th>
              </tr>
            </thead>
            <tbody>
              {options.map((a) => (
                <tr key={a.name}>
                  <th scope="row">
                    <code className="font-mono text-ink">{a.name}</code>
                    {a.required === true ? <span className="ref-req">required</span> : null}
                  </th>
                  <td>
                    <AttrValues a={a} />
                  </td>
                  <td className="ref-desc">
                    {a.description ? <InlineMd text={stripLead(a.description)} /> : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="ref-empty">
          {missing.includes("attributes")
            ? "The schema file states no options for this element."
            : "No options of its own."}
        </p>
      )}
      {globals.length > 0 ? (
        <p className="ref-globals">
          Also takes the global attributes{" "}
          {globals.map((g, i) => (
            <span key={g.name}>
              {i > 0 ? ", " : ""}
              <code className="ref-code">{g.name}</code>
            </span>
          ))}{" "}
          (conventions §2).
        </p>
      ) : null}
    </Section>
  );
}

/* "(optional): ..." / "required. ..." restate the Required column. */
function stripLead(desc: string): string {
  return desc
    .replace(/^\((boolean, )?optional\):\s*/i, "")
    .replace(/^required[.,]\s*/i, "")
    .replace(/^./, (c) => c.toUpperCase());
}

function AttrValues({ a }: { a: TagAttr }) {
  const chips = a.allowedValues;
  return (
    <span className="flex flex-wrap items-center gap-1">
      {chips.length > 0
        ? chips.map((v) => (
            <code key={v} className={"ref-chip" + (a.default === v ? " is-default" : "")}>
              {v}
            </code>
          ))
        : a.type
          ? <span className="font-mono text-xs text-ink-mute">{a.type}</span>
          : <span className="text-ink-faint">text</span>}
      {a.default !== null && a.default !== "" && !chips.includes(a.default) ? (
        <span className="text-xs text-ink-faint">
          default <code className="ref-code">{a.default}</code>
        </span>
      ) : null}
    </span>
  );
}

function Children({ tag: t }: { tag: TagRecord }) {
  // Several generated children share one schema sentence; show it once.
  const notes = new Map<string, string[]>();
  for (const c of t.children) {
    const k = c.note || "";
    notes.set(k, [...(notes.get(k) ?? []), c.name]);
  }
  const shared = notes.size === 1 && t.children.length > 1 ? [...notes.keys()][0] : "";
  return (
    <Section id="children" title="Children">
      {t.children.length === 0 ? (
        <p className="ref-empty">
          No child elements — the content is text or ordinary inline HTML.
        </p>
      ) : (
        <>
          {shared ? (
            <p className="ref-lede">
              <InlineMd text={shared.replace(/^Child(ren)?:\s*/i, "")} />
            </p>
          ) : null}
          <ul className="ref-children" role="list">
            {t.children.map((c) => {
              const own = tagBySlugSafe(c.name);
              return (
                <li key={c.name}>
                  {own ? (
                    <a href={tagHref(c.name)} className="ref-child-name ref-link">
                      &lt;{c.name}&gt;
                    </a>
                  ) : (
                    <code className="ref-child-name">&lt;{c.name}&gt;</code>
                  )}
                  {!shared && c.note ? (
                    <span className="ref-child-note">
                      <InlineMd text={c.note.replace(/^Child(ren)?:\s*/i, "")} />
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </Section>
  );
}

function tagBySlugSafe(name: string): TagRecord | undefined {
  return ALL_TAGS.find((x) => x.name === name);
}

function Box({ tag: t, e, compact }: { tag: TagRecord; e: RefExample; compact?: boolean }) {
  const id = `ex-${e.slot}`;
  if (e.planned) {
    return (
      <figure id={id} className="ref-box is-planned" aria-labelledby={`${id}-title`}>
        <figcaption className="ref-box-head">
          <span className="min-w-0 flex-1">
            <span id={`${id}-title`} className="ref-box-title">
              {e.title} <span className="g-status">slot</span>
            </span>
            <span className="ref-box-caption">
              <InlineMd text={e.caption} />
            </span>
          </span>
        </figcaption>
        <ImageSlot
          name={`${t.name}-${e.slot}`}
          label={`${e.title} — illustration`}
          className="ref-box-slot"
        >
          <span className="ref-slot-tag" aria-hidden="true">
            {e.slot}
          </span>
        </ImageSlot>
      </figure>
    );
  }
  if (e.render === "sem-md") {
    return (
      <div id={id} className="ref-box is-md">
        <p className="ref-box-head">
          <span className="min-w-0 flex-1">
            <span className="ref-box-title">{e.title}</span>
            <span className="ref-box-caption">
              <InlineMd text={e.caption} />
            </span>
          </span>
        </p>
        <SemMdExample
          source={e.code}
          renderedHtml={REFERENCE_SEM_MD_RENDERED}
          chromeLabel="sem-md.md"
        />
      </div>
    );
  }
  return (
    <ExampleBox
      id={id}
      title={e.title}
      caption={e.caption}
      code={e.code}
      filename={e.filename}
      mimeType={e.mimeType}
      render={e.render}
      renderHtml={e.renderHtml}
      compact={compact}
    />
  );
}

function Examples({ tag: t, examples }: { tag: TagRecord; examples: RefExample[] }) {
  const many = examples.length > 2;
  return (
    <Section
      id="examples"
      title="Examples"
      lede={
        examples.length
          ? "Each box is one copy/paste unit: Render shows it working, Source shows the markup, Copy and Save give you the authored source."
          : undefined
      }
    >
      {examples.length === 0 ? (
        <p className="ref-empty">The schema file states no authoring example for this element.</p>
      ) : (
        <div className={many ? "ref-grid" : "flex flex-col gap-6"}>
          {examples.map((e) => (
            <Box key={e.slot} tag={t} e={e} compact={many} />
          ))}
        </div>
      )}
    </Section>
  );
}

function Variants({ tag: t, variants }: { tag: TagRecord; variants: RefExample[] }) {
  return (
    <Section
      id="variants"
      title="Variants"
      lede={
        variants.length
          ? "One box per value of the option that changes how the element looks."
          : undefined
      }
    >
      {variants.length === 0 ? (
        <p className="ref-empty">
          {t.optionsIn ? (
            <>
              Variants, if any, are set on{" "}
              <a href={tagHref(t.optionsIn)} className="ref-link">
                <code className="font-mono">&lt;{t.optionsIn}&gt;</code>
              </a>
              .
            </>
          ) : (
            "No variants — the element has one presentation."
          )}
        </p>
      ) : (
        <div className="ref-grid">
          {variants.map((e) => (
            <Box key={e.slot} tag={t} e={e} compact />
          ))}
        </div>
      )}
    </Section>
  );
}

function Notes({ tag: t }: { tag: TagRecord }) {
  const { detail, gotchas } = splitDescription(t);
  const missing = GAP_MISSING.get(t.name) ?? [];
  const required = t.attributes.filter((a) => a.required === true && !isGlobalAttr(a.description));
  return (
    <Section id="notes" title="Notes">
      {required.length > 0 || gotchas.length > 0 ? (
        <>
          <h3 className="ref-h3">Gotchas</h3>
          <ul className="ref-gotchas" role="list">
            {required.map((a) => (
              <li key={`req-${a.name}`}>
                <code className="ref-code">{a.name}</code> is required.
              </li>
            ))}
            {gotchas.map((g, i) => (
              <li key={i}>
                <InlineMd text={g} />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="ref-empty">No gotchas stated in the schema.</p>
      )}
      {detail.length > 0 ? (
        <>
          <h3 className="ref-h3">More detail</h3>
          <p className="ref-detail">
            <InlineMd text={detail.join(" ")} />
          </p>
        </>
      ) : null}
      {missing.length > 0 ? (
        <p className="ref-detail text-ink-faint">
          The schema file does not state: {missing.join(", ")}.
        </p>
      ) : null}
      <p className="ref-source">
        Source <code className="font-mono">{t.source}</code> · generated from the
        normative schema files of spec v{SPEC_VERSION}, so this page cannot drift
        from the spec. Fields a source does not state stay empty and the page
        says so.
      </p>
    </Section>
  );
}
