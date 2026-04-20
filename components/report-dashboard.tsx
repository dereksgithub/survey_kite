"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { ApiTracePanel } from "@/components/api-trace-panel";
import { browserJsonRequest, type ApiTraceEntry } from "@/lib/app/fetcher";
import { buildReportHighlights, buildReportNarrative } from "@/lib/app/report";
import type { SurveyReportResponse, SurveyResponse } from "@/lib/core/types";

interface ReportDashboardProps {
  surveyId: string;
}

export function ReportDashboard({ surveyId }: ReportDashboardProps) {
  const [survey, setSurvey] = useState<SurveyResponse | null>(null);
  const [report, setReport] = useState<SurveyReportResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [traces, setTraces] = useState<ApiTraceEntry[]>([]);

  function recordTrace(entry: ApiTraceEntry) {
    setTraces((current) => [entry, ...current].slice(0, 12));
  }

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const [surveyResponse, reportResponse] = await Promise.all([
          browserJsonRequest<SurveyResponse>(
            "GET",
            `/api/surveys/${surveyId}`,
            undefined,
            recordTrace,
          ),
          browserJsonRequest<SurveyReportResponse>(
            "GET",
            `/api/reports/surveys/${surveyId}`,
            undefined,
            recordTrace,
          ),
        ]);

        if (!active) {
          return;
        }

        setSurvey(surveyResponse);
        setReport(reportResponse);
        setError(null);
        setLastUpdated(new Date().toLocaleTimeString());
      } catch (loadError) {
        if (!active) {
          return;
        }

        setError(loadError instanceof Error ? loadError.message : "Unable to load report.");
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void load();
    const intervalId = window.setInterval(() => {
      void load();
    }, 10_000);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [surveyId]);

  const highlights = buildReportHighlights(survey, report);
  const narrative = buildReportNarrative(report);

  return (
    <main className="page-shell">
      <section className="page-header">
        <div>
          <p className="eyebrow">Survey report</p>
          <h1>Live dashboard for {surveyId}</h1>
          <p className="lede">
            This page polls the core through server-side proxy routes and keeps the report
            payload visible alongside the creator-visible metrics.
          </p>
        </div>
        <div className="header-actions">
          <Link className="ghost-link" href="/create">
            Back to creator flow
          </Link>
          <span className="status-pill">
            {loading ? "Loading..." : lastUpdated ? `Updated ${lastUpdated}` : "Idle"}
          </span>
        </div>
      </section>

      {error ? <p className="general-issue">{error}</p> : null}

      <section className="report-grid">
        <article className="section-card">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Survey snapshot</p>
              <h2>{survey?.title ?? "Waiting for survey payload"}</h2>
            </div>
            <span className="status-pill">{survey?.status ?? "Pending"}</span>
          </div>
          <p className="section-copy">{survey?.description ?? "Survey metadata appears after the first fetch."}</p>
          <div className="response-chip-row">
            <span className="response-chip">Creator: {survey?.creator_profile_id ?? "Unknown"}</span>
            <span className="response-chip">Domain: {survey?.domain ?? "Unknown"}</span>
            <span className="response-chip">Budget: {survey?.total_budget ?? "Unknown"}</span>
            <span className="response-chip">
              Questions: {survey?.questions?.length ?? 0}
            </span>
          </div>
        </article>

        <article className="section-card">
          <div className="section-heading">
            <div>
              <p className="eyebrow">Report highlights</p>
              <h2>Topline metrics</h2>
            </div>
            <span className="live-pill">Polling every 10s</span>
          </div>
          <div className="metric-grid">
            {highlights.map((highlight) => (
              <article className="metric-card" key={highlight.label}>
                <p>{highlight.label}</p>
                <strong>{highlight.value}</strong>
              </article>
            ))}
          </div>
        </article>

        <article className="section-card">
          <p className="eyebrow">Narrative</p>
          <h2>Ethics and routing context</h2>
          <pre className="json-block narrative-block">{narrative}</pre>
        </article>

        <article className="section-card">
          <p className="eyebrow">Raw report payload</p>
          <h2>Report JSON</h2>
          <pre className="json-block">{JSON.stringify(report, null, 2)}</pre>
        </article>
      </section>

      <ApiTracePanel entries={traces} onClear={() => setTraces([])} title="Report polling trace" />
    </main>
  );
}
