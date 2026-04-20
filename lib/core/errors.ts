import type { CoreErrorPayload, CoreValidationIssueRaw } from "@/lib/core/types";

export interface NormalizedCoreIssue {
  path: string;
  message: string;
  type?: string;
}

export interface NormalizedCoreError {
  status: number;
  message: string;
  issues: NormalizedCoreIssue[];
  detail: unknown;
}

function isValidationIssue(value: unknown): value is CoreValidationIssueRaw {
  return Boolean(
    value &&
      typeof value === "object" &&
      ("msg" in value || "loc" in value || "type" in value),
  );
}

export function normalizeIssuePath(loc: Array<string | number> | undefined) {
  if (!loc || loc.length === 0) {
    return "general";
  }

  return loc
    .filter((segment) => segment !== "body")
    .map((segment) => String(segment))
    .join(".") || "general";
}

export function normalizeCoreError(
  status: number,
  payload: CoreErrorPayload | string | null | undefined,
) {
  const detail =
    typeof payload === "string" ? payload : payload?.detail ?? "Request failed.";

  const issues = Array.isArray(detail)
    ? detail
        .filter(isValidationIssue)
        .map((issue) => ({
          path: normalizeIssuePath(issue.loc),
          message: issue.msg ?? "Invalid value.",
          type: issue.type,
        }))
    : [];

  const message =
    typeof detail === "string"
      ? detail
      : issues[0]?.message ??
        (status >= 500 ? "The core service returned an internal error." : "Request failed.");

  return {
    status,
    message,
    issues,
    detail,
  } satisfies NormalizedCoreError;
}

export class CoreRequestError extends Error {
  status: number;
  payload: CoreErrorPayload | string | null | undefined;
  normalized: NormalizedCoreError;

  constructor(status: number, payload: CoreErrorPayload | string | null | undefined) {
    const normalized = normalizeCoreError(status, payload);
    super(normalized.message);
    this.name = "CoreRequestError";
    this.status = status;
    this.payload = payload;
    this.normalized = normalized;
  }
}

export function getIssuesForPath(
  issues: NormalizedCoreIssue[],
  paths: string[],
) {
  return issues.filter((issue) =>
    paths.some((path) => issue.path === path || issue.path.startsWith(`${path}.`)),
  );
}
