import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { coreRequest } from "@/lib/core/client";
import { CoreRequestError } from "@/lib/core/errors";

const ENV_KEYS = [
  "SURVEYKITE_CORE_URL",
  "SURVEYKITE_API_KEY",
  "SURVEYKITE_REQUEST_TIMEOUT_MS",
] as const;

describe("coreRequest", () => {
  const originals = new Map<string, string | undefined>();

  beforeEach(() => {
    for (const key of ENV_KEYS) {
      originals.set(key, process.env[key]);
      delete process.env[key];
    }
    process.env.SURVEYKITE_CORE_URL = "http://core.test";
    process.env.SURVEYKITE_REQUEST_TIMEOUT_MS = "50";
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
    vi.unstubAllGlobals();
  });

  it("returns parsed JSON and status for 2xx responses", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ status: "ok" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await coreRequest<{ status: string }>("GET", "/v1/health");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(result.status).toBe(200);
    expect(result.data).toEqual({ status: "ok" });
  });

  it("forwards the API key as a bearer token when set", async () => {
    process.env.SURVEYKITE_API_KEY = "sk_demo";
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({}), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await coreRequest<Record<string, unknown>>("POST", "/v1/pricing/quote", {
      base_rate: "0.50",
    });

    const [, init] = fetchMock.mock.calls[0];
    const headers = init?.headers as Headers;
    expect(headers.get("authorization")).toBe("Bearer sk_demo");
    expect(headers.get("content-type")).toBe("application/json");
  });

  it("raises a 504 CoreRequestError when the fetch is aborted", async () => {
    const fetchMock = vi.fn(
      (_input: RequestInfo | URL, init: RequestInit | undefined) =>
        new Promise<Response>((_, reject) => {
          init?.signal?.addEventListener("abort", () => {
            const error = new Error("The operation was aborted.");
            error.name = "AbortError";
            reject(error);
          });
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(coreRequest("GET", "/v1/health")).rejects.toMatchObject({
      status: 504,
      name: "CoreRequestError",
    });
  });

  it("raises a 502 CoreRequestError when the core is unreachable", async () => {
    const failure = new Error("fetch failed") as Error & {
      cause?: { code?: string };
    };
    failure.cause = { code: "ECONNREFUSED" };
    const fetchMock = vi.fn(async () => {
      throw failure;
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(coreRequest("GET", "/v1/health")).rejects.toMatchObject({
      status: 502,
      name: "CoreRequestError",
    });
  });

  it("passes through upstream 4xx failures", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ detail: "nope" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(coreRequest("POST", "/v1/surveys", {})).rejects.toBeInstanceOf(
      CoreRequestError,
    );
  });
});
