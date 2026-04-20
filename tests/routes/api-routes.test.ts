import { beforeEach, describe, expect, it, vi } from "vitest";

import { ConfigurationError } from "@/lib/core/config";
import { CoreRequestError } from "@/lib/core/errors";

const coreRequest = vi.fn();

vi.mock("@/lib/core/client", () => ({
  coreRequest,
}));

describe("api proxy routes", () => {
  beforeEach(() => {
    coreRequest.mockReset();
  });

  it("returns health payloads from the core", async () => {
    coreRequest.mockResolvedValueOnce({
      data: { status: "ok", version: "0.1.0" },
      status: 200,
    });

    const route = await import("@/app/api/health/route");
    const response = await route.GET();

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ status: "ok", version: "0.1.0" });
  });

  it("passes through 400 validation failures", async () => {
    coreRequest.mockRejectedValueOnce(
      new CoreRequestError(400, {
        detail: [{ loc: ["body", "title"], msg: "title required", type: "value_error" }],
      }),
    );

    const route = await import("@/app/api/pricing/quote/route");
    const response = await route.POST(
      new Request("http://localhost/api/pricing/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      detail: [{ loc: ["body", "title"], msg: "title required", type: "value_error" }],
    });
  });

  it("passes through 403 auth failures", async () => {
    coreRequest.mockRejectedValueOnce(
      new CoreRequestError(403, { detail: "Invalid API key." }),
    );

    const route = await import("@/app/api/surveys/route");
    const response = await route.POST(
      new Request("http://localhost/api/surveys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      }),
    );

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toEqual({ detail: "Invalid API key." });
  });

  it("passes through 500 upstream failures on survey reports", async () => {
    coreRequest.mockRejectedValueOnce(
      new CoreRequestError(500, { detail: "Internal error." }),
    );

    const route = await import("@/app/api/reports/surveys/[surveyId]/route");
    const response = await route.GET(new Request("http://localhost"), {
      params: Promise.resolve({ surveyId: "srv_demo_01" }),
    });

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({ detail: "Internal error." });
  });

  it("surfaces configuration errors as 500 with a clear detail", async () => {
    coreRequest.mockRejectedValueOnce(
      new ConfigurationError("SURVEYKITE_CORE_URL is not a valid URL."),
    );

    const route = await import("@/app/api/health/route");
    const response = await route.GET();

    expect(response.status).toBe(500);
    await expect(response.json()).resolves.toEqual({
      detail: "Configuration error: SURVEYKITE_CORE_URL is not a valid URL.",
    });
  });

  it("surfaces upstream 504 timeouts verbatim", async () => {
    coreRequest.mockRejectedValueOnce(
      new CoreRequestError(504, {
        detail: "Core request timed out after 10000ms (GET /v1/health).",
      }),
    );

    const route = await import("@/app/api/health/route");
    const response = await route.GET();

    expect(response.status).toBe(504);
    await expect(response.json()).resolves.toEqual({
      detail: "Core request timed out after 10000ms (GET /v1/health).",
    });
  });
});
