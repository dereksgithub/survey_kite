import "server-only";

import { getCoreConfig } from "@/lib/core/config";
import { CoreRequestError } from "@/lib/core/errors";

type HttpMethod = "GET" | "POST";

export interface CoreResponse<T> {
  data: T;
  status: number;
}

function buildHeaders(apiKey: string | undefined, body: unknown) {
  const headers = new Headers();

  if (apiKey) {
    headers.set("Authorization", `Bearer ${apiKey}`);
  }

  if (body !== undefined) {
    headers.set("Content-Type", "application/json");
  }

  return headers;
}

async function parseResponse(response: Response) {
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    return response.json();
  }

  const text = await response.text();
  return text ? { detail: text } : null;
}

function isAbortError(error: unknown): error is DOMException {
  return (
    (typeof DOMException !== "undefined" &&
      error instanceof DOMException &&
      error.name === "AbortError") ||
    (error instanceof Error && error.name === "AbortError")
  );
}

function isNetworkUnreachable(error: unknown) {
  if (!(error instanceof Error)) {
    return false;
  }

  const cause = (error as Error & { cause?: { code?: string } }).cause;
  const code = cause?.code;
  return (
    code === "ECONNREFUSED" ||
    code === "ENOTFOUND" ||
    code === "EAI_AGAIN" ||
    code === "ECONNRESET" ||
    code === "UND_ERR_SOCKET"
  );
}

export async function coreRequest<T>(
  method: HttpMethod,
  path: string,
  body?: unknown,
) {
  const config = getCoreConfig();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), config.requestTimeoutMs);

  let response: Response;

  try {
    response = await fetch(`${config.baseUrl}${path}`, {
      method,
      headers: buildHeaders(config.apiKey, body),
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
      signal: controller.signal,
    });
  } catch (error) {
    if (isAbortError(error)) {
      throw new CoreRequestError(504, {
        detail: `Core request timed out after ${config.requestTimeoutMs}ms (${method} ${path}).`,
      });
    }

    if (isNetworkUnreachable(error)) {
      throw new CoreRequestError(502, {
        detail: `Core service is unreachable at ${config.baseUrl}. Is surveykite-core running?`,
      });
    }

    throw new CoreRequestError(502, {
      detail: `Failed to reach core at ${config.baseUrl}: ${(error as Error).message}`,
    });
  } finally {
    clearTimeout(timeoutId);
  }

  const payload = await parseResponse(response);

  if (!response.ok) {
    throw new CoreRequestError(response.status, payload);
  }

  return {
    data: payload as T,
    status: response.status,
  } satisfies CoreResponse<T>;
}
