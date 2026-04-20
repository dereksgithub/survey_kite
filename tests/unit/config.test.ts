import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  ConfigurationError,
  __testing,
  getCoreConfig,
  getDemoDefaults,
} from "@/lib/core/config";

const MANAGED_ENV_VARS = [
  "SURVEYKITE_CORE_URL",
  "SURVEYKITE_API_KEY",
  "SURVEYKITE_REQUEST_TIMEOUT_MS",
  "SURVEYKITE_DEFAULT_CREATOR_PROFILE_ID",
  "SURVEYKITE_DEFAULT_CURRENCY",
  "SURVEYKITE_DEFAULT_RAIL",
  "SURVEYKITE_DEFAULT_LANGUAGE",
  "SURVEYKITE_DEFAULT_DEADLINE_DAYS_AHEAD",
  "NEXT_PUBLIC_CORE_DOCS_URL",
] as const;

describe("core config", () => {
  const originals = new Map<string, string | undefined>();

  beforeEach(() => {
    for (const key of MANAGED_ENV_VARS) {
      originals.set(key, process.env[key]);
      delete process.env[key];
    }
  });

  afterEach(() => {
    for (const [key, value] of originals) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
    originals.clear();
  });

  it("returns sane defaults when nothing is set", () => {
    const config = getCoreConfig();
    expect(config.baseUrl).toBe("http://localhost:8000");
    expect(config.apiKey).toBeUndefined();
    expect(config.requestTimeoutMs).toBe(10_000);

    const demo = getDemoDefaults();
    expect(demo.creatorProfileId).toBe("prf_creator_01");
    expect(demo.currency).toBe("USDC");
    expect(demo.rail).toBe("kite");
    expect(demo.language).toBe("en");
    expect(demo.coreDocsUrl).toBeNull();
    expect(demo.deadlineLocal).toMatch(/^\d{4}-\d{2}-\d{2}T23:59$/);
  });

  it("strips trailing slash on base url and passes through api key", () => {
    process.env.SURVEYKITE_CORE_URL = "https://core.example.com/";
    process.env.SURVEYKITE_API_KEY = "sk_demo";

    const config = getCoreConfig();
    expect(config.baseUrl).toBe("https://core.example.com");
    expect(config.apiKey).toBe("sk_demo");
  });

  it("rejects malformed base urls", () => {
    process.env.SURVEYKITE_CORE_URL = "not-a-url";
    expect(() => getCoreConfig()).toThrow(ConfigurationError);
  });

  it("rejects non-http(s) base urls", () => {
    process.env.SURVEYKITE_CORE_URL = "ftp://example.com";
    expect(() => getCoreConfig()).toThrow(/http\(s\)/);
  });

  it("rejects non-positive timeout values", () => {
    process.env.SURVEYKITE_REQUEST_TIMEOUT_MS = "0";
    expect(() => getCoreConfig()).toThrow(/positive integer/);
  });

  it("rejects non-numeric timeout values", () => {
    process.env.SURVEYKITE_REQUEST_TIMEOUT_MS = "fast";
    expect(() => getCoreConfig()).toThrow(ConfigurationError);
  });

  it("rejects creator profile ids that do not match the expected prefix", () => {
    process.env.SURVEYKITE_DEFAULT_CREATOR_PROFILE_ID = "creator01";
    expect(() => getDemoDefaults()).toThrow(ConfigurationError);
  });

  it("accepts scoped creator profile ids", () => {
    process.env.SURVEYKITE_DEFAULT_CREATOR_PROFILE_ID = "prf_kite-public_01";
    expect(getDemoDefaults().creatorProfileId).toBe("prf_kite-public_01");
  });

  it("rejects docs urls without http(s)", () => {
    process.env.NEXT_PUBLIC_CORE_DOCS_URL = "mailto:ops@example.com";
    expect(() => getDemoDefaults()).toThrow(ConfigurationError);
  });

  it("passes through a valid docs url", () => {
    process.env.NEXT_PUBLIC_CORE_DOCS_URL = "https://docs.example.com/openapi";
    expect(getDemoDefaults().coreDocsUrl).toBe("https://docs.example.com/openapi");
  });

  it("computes a deadline that is the configured number of days in the future", () => {
    const baseline = new Date("2026-05-01T00:00:00Z");
    const result = __testing.computeDeadlineLocal(7, baseline);
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}T23:59$/);

    const parsed = new Date(`${result}:00`);
    const diffMs = parsed.getTime() - baseline.getTime();
    expect(diffMs).toBeGreaterThan(6 * 24 * 60 * 60 * 1000);
    expect(diffMs).toBeLessThan(9 * 24 * 60 * 60 * 1000);
  });
});
