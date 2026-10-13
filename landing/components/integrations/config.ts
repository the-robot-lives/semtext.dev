// Single source of truth for the "Supercharge with add-ons" integrations
// section. Swap the placeholder values here when a real hookup lands —
// nothing else in the section should need to change.
//
// Every entry is `planned` until its real hookup exists. The CDN URLs are
// reserved placeholders (`.invalid` never resolves) and the tokens are demo
// strings — never put a real key in this file.

export type IntegrationStatus = "planned";

export type Integration = {
  /** Stable id used for tabs, list keys and aria wiring. */
  id: string;
  /** Display name as it should read on the page. */
  name: string;
  /** Site domain — also the <site> path segment of the CDN placeholder. */
  site: string;
  /** Where the integration's own site lives. */
  url: string;
  /** One line, shown in the list, the modal and the live preview. */
  tagline: string;
  /** A short paragraph, shown in the list fallback and the modal. */
  description: string;
  /** Placeholder bundle URL — swap when the integration ships. */
  cdnUrl: string;
  /** Demo JWT placeholder — a structural fake, not a credential. */
  token: string;
  status: IntegrationStatus;
};

// Structurally a JWT (header.payload.signature, base64url) so the embed
// snippet looks real, but every segment decodes to demo text:
//   header    {"alg":"NONE","typ":"JWT"}
//   payload   "semtext-demo-token"
//   signature "placeholder-signature"
export const DEMO_JWT =
  "eyJhbGciOiJOT05FIiwidHlwIjoiSldUIn0.c2VtdGV4dC1kZW1vLXRva2Vu.cGxhY2Vob2xkZXItc2lnbmF0dXJl";

export const cdnPlaceholder = (site: string) =>
  `https://cdn.example.invalid/${site}/semtext.js`;

export const INTEGRATIONS: Integration[] = [
  {
    id: "therobotlearns",
    name: "The Robot Learns",
    site: "therobotlearns.com",
    url: "https://therobotlearns.com",
    tagline:
      "agentic assisted learning plans tailored to your product and company",
    description:
      "Learning plans assembled by agents around your product, your stack and the way your company works, so each track reads like it was written by someone who has shipped with you. The planned hookup renders those plans as SemText documents — steps, caveats and facts your team can drill or extract.",
    cdnUrl: cdnPlaceholder("therobotlearns.com"),
    token: DEMO_JWT,
    status: "planned",
  },
  {
    id: "therobotplans",
    name: "The Robot Plans",
    site: "therobotplans.com",
    url: "https://therobotplans.com",
    tagline: "an AI-native operational life platform",
    description:
      "Personal todos, team projects, bug tracking, a wiki and OKR planning on one surface where AI agents are co-workers rather than bolted-on assistants. The planned hookup lets a plan document carry its steps and blockers as SemText records.",
    cdnUrl: cdnPlaceholder("therobotplans.com"),
    token: DEMO_JWT,
    status: "planned",
  },
  {
    id: "therobotknows",
    name: "The Robot Knows",
    site: "therobotknows.com",
    url: "https://therobotknows.com",
    tagline: "a consistency-aware knowledge base — a living wiki that writes itself",
    description:
      "You curate a canon and the system generates supplementary material from it, continuously re-checking that everything still agrees with itself. The planned hookup emits generated entries as SemText, so a wiki page ships with its structure machine-readable.",
    cdnUrl: cdnPlaceholder("therobotknows.com"),
    token: DEMO_JWT,
    status: "planned",
  },
  {
    id: "draftamo",
    name: "Draftamo",
    site: "draftamo.com",
    url: "https://draftamo.com",
    tagline: "capture drafts like loading ammo",
    description:
      "Lightning-fast drafting: get the first version down before the thought escapes. The planned hookup saves each draft's structure — facts, steps, caveats — as SemText from the first capture, not as a cleanup pass afterwards.",
    cdnUrl: cdnPlaceholder("draftamo.com"),
    token: DEMO_JWT,
    status: "planned",
  },
  {
    id: "evalanomi",
    name: "Evalanomi",
    site: "evalanomi.com",
    url: "https://evalanomi.com",
    tagline: "scripted AI-agent evaluation with fuzzy conversation state machines",
    description:
      "Define conversation scripts as directed graphs with fuzzy behavioural expectations, run them against live agents, and turn off-script behaviour into documented, scoreable paths. The planned hookup writes each eval run out as a SemText report a model can diff.",
    cdnUrl: cdnPlaceholder("evalanomi.com"),
    token: DEMO_JWT,
    status: "planned",
  },
  {
    id: "agentonomi",
    name: "Agentonomi",
    site: "agentonomi.com",
    url: "https://agentonomi.com",
    tagline: "Model Context Protocol tooling for agent fleets",
    description:
      "A hosted MCP (agent-kit) instance: one place to wire the tool surface your agents share. The planned hookup documents each tool's contract as SemText, so the same file serves the registry and the model reading it.",
    cdnUrl: cdnPlaceholder("agentonomi.com"),
    token: DEMO_JWT,
    status: "planned",
  },
];

/** The authored embed snippet shown in the code shell and the modal. */
export function semIntegrationsSnippet(i: Integration): string {
  return `<sem-integrations data-site="${i.site}">
  <!-- ${i.status} hookup — placeholder CDN URL, demo token -->
  <script
    type="module"
    src="${i.cdnUrl}"
    data-token="${i.token}"
  ></script>
</sem-integrations>`;
}
