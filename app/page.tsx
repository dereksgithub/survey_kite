import Link from "next/link";

import { getDemoDefaults } from "@/lib/core/config";

export default function HomePage() {
  const { coreDocsUrl } = getDemoDefaults();

  return (
    <main className="page-shell">
      <section className="hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">Kite AI hackathon public repo</p>
          <h1>Survey marketplaces for agents need protocol rigor, not mock dashboards.</h1>
          <p className="lede">
            SurveyKite pairs a creator-facing public app with a running FastAPI core. The
            web experience stays public-repo friendly while pricing, validation, and
            reporting remain anchored in the live survey engine.
          </p>
          <div className="hero-actions">
            <Link className="button button-strong" href="/create">
              Launch creator console
            </Link>
            {coreDocsUrl ? (
              <a
                className="ghost-link"
                href={coreDocsUrl}
                rel="noreferrer"
                target="_blank"
              >
                Open core docs
              </a>
            ) : (
              <Link className="ghost-link" href="/api/health">
                Probe core health
              </Link>
            )}
          </div>
        </div>
        <div className="hero-panel">
          <div className="hero-orbit" />
          <div className="hero-stat-card">
            <p>Public repo focus</p>
            <strong>Creator MVP</strong>
          </div>
          <div className="hero-stat-card">
            <p>Integration boundary</p>
            <strong>HTTP only</strong>
          </div>
          <div className="hero-stat-card">
            <p>Judge-visible proof</p>
            <strong>API traces</strong>
          </div>
        </div>
      </section>

      <section className="landing-grid">
        <article className="section-card">
          <p className="eyebrow">Why this build</p>
          <h2>Demo-first, but structurally clean</h2>
          <p className="section-copy">
            The app emphasizes a guided creator story for hackathon judges while keeping the
            HTTP client and route handlers reusable for future A2A, delegation, and channel
            flows.
          </p>
        </article>
        <article className="section-card">
          <p className="eyebrow">Included in v1</p>
          <h2>Health, quote, validate, create, report</h2>
          <p className="section-copy">
            The creator console covers the most convincing path from survey conception to a
            live report page, with field-level validation feedback mapped back into the
            draft editor.
          </p>
        </article>
        <article className="section-card">
          <p className="eyebrow">Deferred to phase 2</p>
          <h2>A2A, delegation, and WhatsApp</h2>
          <p className="section-copy">
            The public repo leaves those flows out of the first release so the creator
            experience can stay polished and credible.
          </p>
        </article>
      </section>

      <section className="landing-grid">
        <article className="section-card">
          <p className="eyebrow">Interface contract</p>
          <h2>Server-side proxy routes</h2>
          <div className="response-chip-row">
            <span className="response-chip">GET /api/health</span>
            <span className="response-chip">POST /api/pricing/quote</span>
            <span className="response-chip">POST /api/surveys/validate</span>
            <span className="response-chip">POST /api/surveys</span>
            <span className="response-chip">GET /api/surveys/[surveyId]</span>
            <span className="response-chip">
              GET /api/reports/surveys/[surveyId]
            </span>
          </div>
        </article>
        <article className="section-card">
          <p className="eyebrow">Core constraints</p>
          <h2>What the public repo respects</h2>
          <ul className="principles-list">
            <li>No client-exposed API key.</li>
            <li>No direct imports from the Python core.</li>
            <li>No float-based money payloads.</li>
            <li>No demographic storage in this repo.</li>
          </ul>
        </article>
      </section>
    </main>
  );
}
