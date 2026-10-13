// <sem-integration-preview> — a small Lit element that stands in for the live
// rendering an integration's own bundle will provide once its real hookup
// ships. It is a genuine LitElement (shadow DOM, lit html templates) so the
// "live" tab demonstrates the third tier honestly: locally rendered Lit,
// fed by the section's config, with the production bundle still a planned
// CDN fetch.
import { LitElement, css, html } from "lit";

export class SemIntegrationPreview extends LitElement {
  static properties = {
    name: {},
    site: {},
    tagline: {},
    status: {},
  };

  declare name: string;
  declare site: string;
  declare tagline: string;
  declare status: string;

  constructor() {
    super();
    this.name = "";
    this.site = "";
    this.tagline = "";
    this.status = "planned";
  }

  static styles = css`
    :host {
      display: block;
      font-family: inherit;
    }
    .card {
      border: 1px solid #2c3550;
      border-radius: 0.75rem;
      background: #131a2e;
      padding: 1.1rem 1.25rem;
    }
    .eyebrow {
      margin: 0;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.66rem;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: #8b93ab;
    }
    .name {
      margin: 0.4rem 0 0;
      font-size: 1rem;
      font-weight: 600;
      color: #e8ebf4;
    }
    .tagline {
      margin: 0.35rem 0 0;
      font-size: 0.82rem;
      line-height: 1.5;
      color: #a7aec4;
    }
    .row {
      margin-top: 0.7rem;
      display: flex;
      align-items: center;
      gap: 0.5rem;
      flex-wrap: wrap;
    }
    .pill {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.64rem;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      border: 1px solid rgba(251, 191, 36, 0.4);
      color: #fbbf24;
      border-radius: 999px;
      padding: 0.1rem 0.55rem;
    }
    .site {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.72rem;
      color: #b39df1;
    }
  `;

  render() {
    return html`
      <div class="card" data-status=${this.status}>
        <p class="eyebrow">sem-integrations · live preview</p>
        <p class="name">${this.name}</p>
        <p class="tagline">${this.tagline}</p>
        <div class="row">
          <span class="pill">${this.status}</span>
          <span class="site">${this.site}</span>
        </div>
      </div>
    `;
  }
}

if (!customElements.get("sem-integration-preview")) {
  customElements.define("sem-integration-preview", SemIntegrationPreview);
}
