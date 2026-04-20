import "server-only";

export class ConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ConfigurationError";
  }
}

export interface CoreConfig {
  baseUrl: string;
  apiKey?: string;
  requestTimeoutMs: number;
}

export interface DemoDefaults {
  creatorProfileId: string;
  currency: string;
  rail: string;
  language: string;
  deadlineLocal: string;
  coreDocsUrl: string | null;
}

const DEFAULT_BASE_URL = "http://localhost:8000";
const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_CREATOR_PROFILE_ID = "prf_creator_01";
const DEFAULT_CURRENCY = "USDC";
const DEFAULT_RAIL = "kite";
const DEFAULT_LANGUAGE = "en";
const DEFAULT_DEADLINE_DAYS_AHEAD = 14;
const PROFILE_ID_PATTERN = /^prf_[A-Za-z0-9_-]+$/;

function readString(name: string) {
  const raw = process.env[name];

  if (raw === undefined) {
    return undefined;
  }

  const trimmed = raw.trim();
  return trimmed === "" ? undefined : trimmed;
}

function parseBaseUrl(value: string | undefined) {
  if (!value) {
    return DEFAULT_BASE_URL;
  }

  try {
    const url = new URL(value);

    if (url.protocol !== "http:" && url.protocol !== "https:") {
      throw new ConfigurationError(
        `SURVEYKITE_CORE_URL must be http(s); received "${value}".`,
      );
    }

    return value.replace(/\/$/, "");
  } catch (error) {
    if (error instanceof ConfigurationError) {
      throw error;
    }

    throw new ConfigurationError(
      `SURVEYKITE_CORE_URL is not a valid URL: "${value}".`,
    );
  }
}

function parseTimeoutMs(value: string | undefined) {
  if (!value) {
    return DEFAULT_TIMEOUT_MS;
  }

  const parsed = Number.parseInt(value, 10);

  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new ConfigurationError(
      `SURVEYKITE_REQUEST_TIMEOUT_MS must be a positive integer (ms); received "${value}".`,
    );
  }

  return parsed;
}

function parseDeadlineDaysAhead(value: string | undefined) {
  if (!value) {
    return DEFAULT_DEADLINE_DAYS_AHEAD;
  }

  const parsed = Number.parseInt(value, 10);

  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new ConfigurationError(
      `SURVEYKITE_DEFAULT_DEADLINE_DAYS_AHEAD must be a positive integer (days); received "${value}".`,
    );
  }

  return parsed;
}

function parseCreatorProfileId(value: string | undefined) {
  if (!value) {
    return DEFAULT_CREATOR_PROFILE_ID;
  }

  if (!PROFILE_ID_PATTERN.test(value)) {
    throw new ConfigurationError(
      `SURVEYKITE_DEFAULT_CREATOR_PROFILE_ID must match /^prf_[A-Za-z0-9_-]+$/; received "${value}".`,
    );
  }

  return value;
}

function parseDocsUrl(value: string | undefined) {
  if (!value) {
    return null;
  }

  try {
    const url = new URL(value);

    if (url.protocol !== "http:" && url.protocol !== "https:") {
      throw new ConfigurationError(
        `NEXT_PUBLIC_CORE_DOCS_URL must be http(s); received "${value}".`,
      );
    }

    return value;
  } catch (error) {
    if (error instanceof ConfigurationError) {
      throw error;
    }

    throw new ConfigurationError(
      `NEXT_PUBLIC_CORE_DOCS_URL is not a valid URL: "${value}".`,
    );
  }
}

function computeDeadlineLocal(daysAhead: number, now: Date = new Date()) {
  const target = new Date(now.getTime() + daysAhead * 24 * 60 * 60 * 1000);
  const year = target.getFullYear();
  const month = String(target.getMonth() + 1).padStart(2, "0");
  const day = String(target.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}T23:59`;
}

export function getCoreConfig(): CoreConfig {
  return {
    baseUrl: parseBaseUrl(readString("SURVEYKITE_CORE_URL")),
    apiKey: readString("SURVEYKITE_API_KEY"),
    requestTimeoutMs: parseTimeoutMs(readString("SURVEYKITE_REQUEST_TIMEOUT_MS")),
  };
}

export function getDemoDefaults(): DemoDefaults {
  const daysAhead = parseDeadlineDaysAhead(
    readString("SURVEYKITE_DEFAULT_DEADLINE_DAYS_AHEAD"),
  );

  return {
    creatorProfileId: parseCreatorProfileId(
      readString("SURVEYKITE_DEFAULT_CREATOR_PROFILE_ID"),
    ),
    currency: readString("SURVEYKITE_DEFAULT_CURRENCY") ?? DEFAULT_CURRENCY,
    rail: readString("SURVEYKITE_DEFAULT_RAIL") ?? DEFAULT_RAIL,
    language: readString("SURVEYKITE_DEFAULT_LANGUAGE") ?? DEFAULT_LANGUAGE,
    deadlineLocal: computeDeadlineLocal(daysAhead),
    coreDocsUrl: parseDocsUrl(readString("NEXT_PUBLIC_CORE_DOCS_URL")),
  };
}

export const __testing = {
  computeDeadlineLocal,
  parseBaseUrl,
  parseTimeoutMs,
  parseCreatorProfileId,
  parseDocsUrl,
  parseDeadlineDaysAhead,
};
