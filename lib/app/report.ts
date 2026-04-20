import type { SurveyReportResponse, SurveyResponse } from "@/lib/core/types";

export interface ReportHighlight {
  label: string;
  value: string;
}

function firstDefined(...values: unknown[]) {
  return values.find((value) => value !== undefined && value !== null && value !== "");
}

function displayValue(value: unknown) {
  if (value === undefined || value === null || value === "") {
    return "Unavailable";
  }

  if (typeof value === "string") {
    return value;
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  return JSON.stringify(value, null, 2);
}

export function buildReportHighlights(
  survey: SurveyResponse | null,
  report: SurveyReportResponse | null,
) {
  const items: ReportHighlight[] = [
    {
      label: "Status",
      value: displayValue(firstDefined(report?.status, survey?.status, "draft")),
    },
    {
      label: "Target responses",
      value: displayValue(
        firstDefined(report?.target_response_count, survey?.target_response_count),
      ),
    },
    {
      label: "Collected responses",
      value: displayValue(
        firstDefined(
          report?.collected_response_count,
          report?.response_count,
          report?.completed_responses,
        ),
      ),
    },
    {
      label: "Completion rate",
      value: displayValue(firstDefined(report?.completion_rate)),
    },
    {
      label: "Spend to date",
      value: displayValue(firstDefined(report?.spend_to_date)),
    },
    {
      label: "Average quality",
      value: displayValue(firstDefined(report?.average_quality_score)),
    },
  ];

  return items;
}

export function buildReportNarrative(report: SurveyReportResponse | null) {
  if (!report) {
    return "The report stream will populate after the first successful API fetch.";
  }

  const summary = firstDefined(report.ethics_summary, report.routing_summary);

  if (!summary) {
    return "The core did not provide ethics or routing commentary yet, so the dashboard falls back to raw report data below.";
  }

  return typeof summary === "string" ? summary : JSON.stringify(summary, null, 2);
}
