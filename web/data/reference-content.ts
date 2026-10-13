/*
 * Site-side presentation layer for the /reference pages.
 *
 * data/elements.json stays the contract (generated from the spec's schema
 * files — never hand-edited). This file only decides how that contract is
 * PRESENTED to a first-time reader:
 *
 *   - ONE_LINERS: a plain-English one-line summary per element, used as
 *     the first line of each element page and on the index cards. The
 *     generated `summary` is often the schema file's first sentence
 *     (sometimes a resolved design question, sometimes 200 characters of
 *     contract), which is accurate but not what a newcomer needs first.
 *     Each line here restates the element's own schema description in
 *     plain words — nothing in them goes beyond the spec.
 *   - splitDescription: the schema description cut into "what it's for"
 *     (the first sentences) and the remaining detail, with caution
 *     sentences pulled out as gotchas.
 *   - examplesFor / variantsFor: the example and variant boxes, read from
 *     elements.json `examples` / `variants` when the generator emits them,
 *     else from the authored `example` plus the supplement below.
 */

import type { TagExampleData, TagRecord } from "@/data/reference-glossary";

export type RenderKind = "semtext" | "npl" | "dataviz" | "sem-md" | null;

export interface RefExample {
  /** Stable anchor / image-slot key, unique within the page. */
  slot: string;
  title: string;
  caption: string;
  /** The authored source — what Copy and Save always address. */
  code: string;
  filename: string;
  mimeType?: string;
  render: RenderKind;
  /** What the Render view mounts, when it differs from `code`. */
  renderHtml?: string;
  /** A planned slot with no example yet (rendered as a placeholder). */
  planned?: boolean;
}

export const ONE_LINERS: Record<string, string> = {
  agent: "Notes about the document for a model to read: a name, a bio and instructions.",
  conclusion: "The takeaway half of a sem-fact — the part extraction returns as the claim.",
  highlight: "A phrase inside sem-details prose that quiz view hides so the reader can recall it.",
  "npl-artifact": "Shows a piece of model output (code, a document, a table) as a titled card.",
  "npl-cot": "Shows the reasoning steps and the answer they reach, folded away by default.",
  "npl-critique": "A review of one thing from one viewpoint: strengths, weaknesses and a verdict.",
  "npl-declaration": "A banner naming the NPL rules version (or extension) a document follows.",
  "npl-directive": "A small chip carrying one inline instruction to the model.",
  "npl-example": "A placeholder component that shows how an npl-* component is built.",
  "npl-intent": "States a goal: overview, scope, outcomes and the assumptions behind it.",
  "npl-mode": "Lists the thinking modes an agent works in, one chip per mode.",
  "npl-mood": "A chip showing an agent's mood as an emoji and a word.",
  "npl-thought": "A group of typed thought bubbles — observations, tangents and the like.",
  "npl-vos": "Brackets a persona's reply with its inner state: impulse, plan, mood, standards.",
  "sem-audiences": "Declares the reader profiles a document writes for, so content can target them.",
  "sem-chronology": "A timeline: dated events, in order.",
  "sem-code": "A code listing that keeps its filename, language and highlighted lines.",
  "sem-data-join": "Joins two data sources on a shared column so queries can read the result.",
  "sem-data-query": "The query a data visualizer runs by default; readers can edit it in place.",
  "sem-data-source": "One table of data — inline, CSV, YAML or a file — inside a data visualizer.",
  "sem-data-visualizer": "Turns tables of data in the document into sortable, switchable, queryable views.",
  "sem-detail": "One passage of recall prose inside sem-details.",
  "sem-details": "Prose whose key phrases can be hidden, so a reader can test their recall.",
  "sem-distractor": "A wrong answer for quiz view — never extracted as a claim.",
  "sem-embed": "Pulls another SemText document, or one block of it, into this one.",
  "sem-enhanced-document": "The root wrapper a SemText document needs around its content.",
  "sem-event": "One dated event in a sem-chronology timeline.",
  "sem-fact": "One fact: a statement and its conclusion, citable by id.",
  "sem-facts": "A set of facts a reader can view as a list, flashcards or a quiz.",
  "sem-md": "A block written in Markdown and rendered as HTML in the browser.",
  "sem-note": "A callout set beside the text: info, warning, tip or danger.",
  "sem-option": "One answer to a sem-question; `correct` marks the right one.",
  "sem-procedure": "Ordered steps, each marked done, current, todo or blocked.",
  "sem-profile": "One reader profile declared inside sem-audiences.",
  "sem-progress": "A progress bar for one completion value between 0 and 1.",
  "sem-properties": "A list of key/value pairs, like a definition list.",
  "sem-property": "One key/value pair inside sem-properties.",
  "sem-question": "A quiz question with answer options.",
  "sem-reader": "Reading tools for a long document: outline, progress bar, type and theme controls.",
  "sem-reference": "One numbered entry in a sem-references list.",
  "sem-references": "A numbered reference list that the prose cites with plain links.",
  "sem-reveal": "A question with its answer hidden until the reader opens it.",
  "sem-source": "Lets a reader flip a section between its rendered view and its markup.",
  "sem-step": "One step inside a sem-procedure.",
  "sem-table": "A table the reader can sort and filter — the HTML table is the data.",
  "sem-view": "One tab inside sem-views.",
  statement: "The prompt half of a sem-fact — what the reader sees first.",
  "sem-views": "Tabs: one topic shown from several views, one view at a time.",
};

/*
 * "What it's for" overrides, only where the schema description is not a
 * description (sem-views' schema opens with a resolved naming question).
 * Restated from the schema's own attribute contract (name, active, id).
 */
const WHAT_FOR: Record<string, string> = {
  "sem-views":
    "Use it when the same content reads better from more than one angle — Helm vs ArgoCD, macOS vs Linux. Each `sem-view` child is one tab with a `name`; the reader sees one at a time, and an `id` on the container makes each view deep-linkable (`#deploy/argocd`).",
  "sem-view":
    "One tab of a `sem-views` group. Its `name` is the tab label; `active` marks the view shown first (otherwise the first view is).",
};

export function oneLiner(t: TagRecord): string {
  return ONE_LINERS[t.name] ?? t.summary ?? "";
}

/* ———————————————————————— description split ———————————————————————— */

const CAUTION =
  /\b(never|must|only|required|ignored|not|no|without|zero-JS|cannot|deferred|instead)\b/i;

function sentences(text: string): string[] {
  return text
    .replace(/\s+/g, " ")
    .trim()
    .split(/(?<=[.!?])\s+(?=[A-Z`*(❓⟪⌜<])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

export interface DescriptionParts {
  whatFor: string;
  detail: string[];
  gotchas: string[];
}

export function splitDescription(t: TagRecord): DescriptionParts {
  let desc = t.description || "";
  if (t.summary && desc.startsWith(t.summary)) {
    desc = desc.slice(t.summary.length).trim();
  }
  const all = sentences(desc);
  const override = WHAT_FOR[t.name];
  if (override) {
    return { whatFor: override, detail: [], gotchas: [] };
  }
  // Short: the first sentence, plus the second only while the pair stays
  // a paragraph a newcomer reads in one breath.
  const take = all.length > 1 && (all[0] + all[1]).length <= 260 ? 2 : 1;
  const head = all.slice(0, take);
  const rest = all.slice(take);
  return {
    whatFor: head.join(" ") || t.summary || "",
    detail: rest.filter((s) => !CAUTION.test(s)),
    gotchas: rest.filter((s) => CAUTION.test(s)),
  };
}

/** Options every element accepts — listed once, not as table rows. */
export function isGlobalAttr(description: string): boolean {
  return /global attribute catalog/i.test(description);
}

/* ——————————————————————————— render kinds ——————————————————————————— */

/*
 * Elements the browser cannot show as anything but the source: chrome-only
 * (sem-reader renders inert), not implemented (sem-embed), or inert by
 * contract (agent).
 */
const SOURCE_ONLY = new Set(["sem-reader", "sem-embed", "agent"]);
const DATAVIZ = new Set([
  "sem-data-visualizer",
  "sem-data-source",
  "sem-data-join",
  "sem-data-query",
]);

export function renderKind(t: TagRecord): RenderKind {
  if (t.name === "sem-md") return "sem-md";
  if (DATAVIZ.has(t.name)) return "dataviz";
  if (t.family === "npl") return "npl";
  if (SOURCE_ONLY.has(t.name)) return null;
  return "semtext";
}

/* ——————————————————————————— data visualizer ——————————————————————————— */

/*
 * The visualizer examples already present on this site (the /dataviz/
 * showcase's two documents and their fixture files), split into one box
 * per input or option. File sources point at /dataviz/data/ absolutely so
 * they resolve from /reference/<element>/ too. The join and query boxes
 * carry the same fixtures INLINE (data-format csv / yaml): the bundle
 * resolves a join when the visualizer is wired, before file sources have
 * fetched, so file-backed buckets log "unknown bucket" there (the /dataviz/
 * showcase does) — inline buckets exist at wiring time.
 */
const DV_CSV_FILE = `<sem-data-visualizer id="dv-ref-csv">
  <sem-data-source data-name="Services" source="/dataviz/data/services.csv"></sem-data-source>
</sem-data-visualizer>`;

const DV_YAML_FILE = `<sem-data-visualizer id="dv-ref-yaml">
  <sem-data-source data-name="Regions" source="/dataviz/data/regions.yaml"></sem-data-source>
</sem-data-visualizer>`;

const DV_VIEWS = `<sem-data-visualizer id="dv-ref-fleet">
  <sem-data-source data-name="Fleet" data-views="all=*; operators=name, replicas" data-view="all">| name   | region | port | replicas |
|--------|--------|------|----------|
| auth   | eu     | 8080 | 3        |
| billing| us     | 8443 | 2        |
| pages  | ap     | 3000 | 2        |
| search | eu     | 9200 | 5        |</sem-data-source>
</sem-data-visualizer>`;

const DV_JOIN = `<sem-data-visualizer id="dv-ref-join">
  <sem-data-source data-name="Services" data-format="csv">name,region,port,replicas
auth,eu,8080,3
billing,us,8443,2
pages,ap,3000,2
search,eu,9200,5</sem-data-source>
  <sem-data-source data-name="Regions" data-format="yaml">- region: eu
  zone: eu-west-1
  latency_ms: 24
- region: us
  zone: us-east-1
  latency_ms: 81
- region: ap
  zone: ap-south-1
  latency_ms: 132</sem-data-source>
  <sem-data-join data-name="Service Regions" data-left="Services" data-right="Regions" data-on="region"></sem-data-join>
</sem-data-visualizer>`;

const DV_QUERY = `<sem-data-visualizer id="dv-ref-query">
  <sem-data-source data-name="Services" data-format="csv">name,region,port,replicas
auth,eu,8080,3
billing,us,8443,2
pages,ap,3000,2
search,eu,9200,5</sem-data-source>
  <sem-data-source data-name="Regions" data-format="yaml">- region: eu
  zone: eu-west-1
  latency_ms: 24
- region: us
  zone: us-east-1
  latency_ms: 81
- region: ap
  zone: ap-south-1
  latency_ms: 132</sem-data-source>
  <sem-data-join data-name="Service Regions" data-left="Services" data-right="Regions" data-on="region"></sem-data-join>
  <sem-data-query>SELECT name, port, zone, latency_ms FROM service-regions ORDER BY latency_ms DESC</sem-data-query>
</sem-data-visualizer>`;

function dv(
  slot: string,
  title: string,
  caption: string,
  code: string,
): RefExample {
  return { slot, title, caption, code, filename: `${slot}.html`, render: "dataviz" };
}

const DV_EXAMPLES: RefExample[] = [
  dv(
    "csv-source",
    "CSV file source",
    "An empty sem-data-source with `source` pointing at a .csv file; the header row names the columns.",
    DV_CSV_FILE,
  ),
  dv(
    "yaml-source",
    "YAML file source",
    "The same element reading a YAML list of mappings; the format is sniffed from the payload.",
    DV_YAML_FILE,
  ),
  dv(
    "table-views",
    "Table view with named views",
    "An inline Markdown table; `data-views` declares column sets the reader switches between.",
    DV_VIEWS,
  ),
  dv(
    "join",
    "A join of two sources",
    "Inline CSV and YAML sources; sem-data-join declares a third bucket, their inner join on `region`, for a query to read (next box).",
    DV_JOIN,
  ),
  dv(
    "query",
    "An editable default query",
    "sem-data-query runs a read-only SELECT over the joined bucket; edits re-run as you type.",
    DV_QUERY,
  ),
];

/*
 * Slots with no example yet. The shipped reading bundle has no chart view,
 * so the bar chart is a placeholder until the npl team adds the option (and
 * its example) to the schema — elements.json `examples` then fills it.
 */
const DV_PLANNED: RefExample[] = [
  {
    slot: "bar-chart",
    title: "Bar chart",
    caption: "Planned — no chart view ships in the reading bundle yet. Its example lands here from elements.json.",
    code: "",
    filename: "bar-chart.html",
    render: null,
    planned: true,
  },
];

const IN_CONTEXT: Record<string, RefExample[]> = {
  "sem-data-source": [DV_EXAMPLES[0], DV_EXAMPLES[1]],
  "sem-data-join": [DV_EXAMPLES[3]],
  "sem-data-query": [DV_EXAMPLES[4]],
};

/* ——————————————————————————— examples ——————————————————————————— */

function fromData(t: TagRecord, list: TagExampleData[] | undefined, kind: string): RefExample[] {
  if (!Array.isArray(list)) return [];
  const out: RefExample[] = [];
  list.forEach((e, i) => {
    const code = typeof e === "string" ? e : e.code ?? e.example ?? "";
    if (!code) return;
    const slot = (typeof e === "object" && e.slot) || `${kind}-${i + 1}`;
    out.push({
      slot,
      title:
        (typeof e === "object" && e.title) ||
        (typeof e === "object" && e.attribute && e.value
          ? `${e.attribute}="${e.value}"`
          : `Example ${i + 1}`),
      caption: (typeof e === "object" && e.caption) || `From ${t.source}.`,
      code,
      filename: `${t.name}-${slot}.html`,
      render: renderKind(t),
    });
  });
  return out;
}

/** Wrap a lone data-source fragment so it renders inside a visualizer. */
function dvRenderHtml(t: TagRecord, code: string): string | undefined {
  if (t.name === "sem-data-source") {
    return `<sem-data-visualizer id="dv-ref-authored">\n${code}\n</sem-data-visualizer>`;
  }
  return undefined;
}

export function examplesFor(t: TagRecord): RefExample[] {
  const kind = renderKind(t);
  const out: RefExample[] = [];
  if (t.example) {
    // join / query fragments name buckets the fragment does not declare,
    // so they read as source only; their in-context box below renders.
    const fragmentOnly = t.name === "sem-data-join" || t.name === "sem-data-query";
    out.push({
      slot: "authored",
      title: "Authored example",
      caption: `The example from ${t.source}, verbatim — paste it into any SemText document.`,
      code: t.example,
      filename: t.name === "sem-md" ? "sem-md.md" : `${t.name}.html`,
      mimeType: t.name === "sem-md" ? "text/markdown" : undefined,
      render: fragmentOnly ? null : kind,
      renderHtml: kind === "dataviz" ? dvRenderHtml(t, t.example) : undefined,
    });
  }
  out.push(...fromData(t, t.examples, "example"));
  if (t.name === "sem-data-visualizer") {
    const have = new Set(out.map((e) => e.slot));
    out.push(...DV_EXAMPLES.filter((e) => !have.has(e.slot)));
    const filled = new Set(out.map((e) => e.slot));
    out.push(...DV_PLANNED.filter((e) => !filled.has(e.slot)));
  } else if (IN_CONTEXT[t.name] && !(t.examples && t.examples.length)) {
    out.push(
      ...IN_CONTEXT[t.name].map((e) => ({
        ...e,
        title: `In a visualizer: ${e.title.toLowerCase()}`,
      })),
    );
  }
  return out;
}

/* ——————————————————————————— variants ——————————————————————————— */

/*
 * Variant bodies for sem-note: the authored example's body is the
 * placeholder "body HTML", which renders as an unreadable callout. The
 * texts restate what each variant is for, per the schema's own wording.
 */
const VARIANT_BODY: Record<string, Record<string, string>> = {
  "sem-note": {
    info: "Background the reader may want; the default accent.",
    warning: "Something that can go wrong if the reader skips it.",
    tip: "A shortcut or a better way to do the same thing.",
    danger: "An action that loses data or cannot be undone.",
  },
};

/** Variant-selecting attributes: `variant` and `view-as` with ≥2 values. */
const VARIANT_ATTRS = new Set(["variant", "view-as"]);

function setAttr(openTag: string, name: string, value: string): string {
  const re = new RegExp(`(\\s${name})(=("[^"]*"|'[^']*'|[^\\s>]+))?(?=[\\s/>])`);
  if (re.test(openTag)) return openTag.replace(re, ` ${name}="${value}"`);
  return openTag.replace(/^(<[\w-]+)/, `$1 ${name}="${value}"`);
}

function deriveVariant(t: TagRecord, attr: string, value: string): string | null {
  const ex = t.example;
  const open = new RegExp(`<${t.name}(\\s[^>]*)?>`);
  const m = open.exec(ex);
  if (!m) return null;
  const body = VARIANT_BODY[t.name]?.[value];
  if (body) {
    return `<${t.name} ${attr}="${value}">${body}</${t.name}>`;
  }
  // The first element of this tag in the authored example, attribute set.
  const start = m.index;
  const close = `</${t.name}>`;
  const end = ex.indexOf(close, start);
  if (end < 0) return null;
  const block = ex.slice(start, end + close.length);
  return setAttr(m[0], attr, value) + block.slice(m[0].length);
}

export function variantsFor(t: TagRecord): RefExample[] {
  const fromJson = fromData(t, t.variants, "variant");
  if (fromJson.length) return fromJson;
  if (t.optionsIn || !t.example) return [];
  const kind = renderKind(t);
  const out: RefExample[] = [];
  for (const a of t.attributes) {
    if (!VARIANT_ATTRS.has(a.name) || a.allowedValues.length < 2) continue;
    for (const v of a.allowedValues) {
      const code = deriveVariant(t, a.name, v);
      if (!code) continue;
      const isDefault = a.default === v;
      out.push({
        slot: `${a.name}-${v}`,
        title: `${a.name}="${v}"${isDefault ? " (default)" : ""}`,
        caption: VARIANT_BODY[t.name]?.[v]
          ? `A ${t.name} with ${a.name}="${v}" — copy it and replace the text.`
          : `The authored example with ${a.name} set to ${v}.`,
        code,
        filename: `${t.name}-${v}.html`,
        render: kind,
      });
    }
  }
  return out;
}
