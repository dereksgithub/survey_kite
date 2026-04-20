"use client";

import { useState } from "react";

import type { ApiTraceEntry } from "@/lib/app/fetcher";

interface ApiTracePanelProps {
  entries: ApiTraceEntry[];
  title?: string;
  onClear?: () => void;
}

function renderJson(value: unknown) {
  if (value === undefined) {
    return "No payload";
  }

  return JSON.stringify(value, null, 2);
}

export function ApiTracePanel({
  entries,
  title = "API trace",
  onClear,
}: ApiTracePanelProps) {
  const [open, setOpen] = useState(false);

  return (
    <aside className={`trace-panel ${open ? "trace-panel-open" : ""}`}>
      <div className="trace-toolbar">
        <div>
          <p className="eyebrow">Live backend visibility</p>
          <h3>{title}</h3>
        </div>
        <div className="trace-toolbar-actions">
          {onClear ? (
            <button className="ghost-button" onClick={onClear} type="button">
              Clear
            </button>
          ) : null}
          <button
            aria-expanded={open}
            className="ghost-button"
            onClick={() => setOpen((value) => !value)}
            type="button"
          >
            {open ? "Collapse" : "Expand"}
          </button>
        </div>
      </div>
      {open ? (
        <div className="trace-list">
          {entries.length === 0 ? (
            <p className="empty-state">
              Internal route calls will appear here with the request body, response body,
              and timing.
            </p>
          ) : (
            entries.map((entry) => (
              <article className="trace-entry" key={entry.id}>
                <div className="trace-entry-header">
                  <span className="trace-method">{entry.method}</span>
                  <span className="trace-path">{entry.path}</span>
                  <span className="trace-status">HTTP {entry.status}</span>
                  <span className="trace-duration">{entry.durationMs}ms</span>
                </div>
                <div className="trace-columns">
                  <div>
                    <p className="trace-label">Request</p>
                    <pre className="json-block">{renderJson(entry.requestBody)}</pre>
                  </div>
                  <div>
                    <p className="trace-label">Response</p>
                    <pre className="json-block">{renderJson(entry.responseBody)}</pre>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      ) : null}
    </aside>
  );
}
