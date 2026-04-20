"use client";

import { CoreRequestError } from "@/lib/core/errors";

export interface ApiTraceEntry {
  id: string;
  method: string;
  path: string;
  requestBody?: unknown;
  responseBody?: unknown;
  status: number;
  durationMs: number;
  createdAt: string;
}

export type TraceRecorder = (entry: ApiTraceEntry) => void;

async function parseBrowserResponse(response: Response) {
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    return response.json();
  }

  const text = await response.text();
  return text ? { detail: text } : null;
}

export async function browserJsonRequest<T>(
  method: "GET" | "POST",
  path: string,
  body?: unknown,
  recordTrace?: TraceRecorder,
) {
  const started = performance.now();
  const response = await fetch(path, {
    method,
    headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const payload = await parseBrowserResponse(response);
  const durationMs = Math.round(performance.now() - started);

  recordTrace?.({
    id: globalThis.crypto.randomUUID(),
    method,
    path,
    requestBody: body,
    responseBody: payload,
    status: response.status,
    durationMs,
    createdAt: new Date().toISOString(),
  });

  if (!response.ok) {
    throw new CoreRequestError(response.status, payload);
  }

  return payload as T;
}
