import { NextResponse } from "next/server";

import { coreRequest } from "@/lib/core/client";
import { ConfigurationError } from "@/lib/core/config";
import { CoreRequestError } from "@/lib/core/errors";

function parseInvalidJson(error: unknown) {
  if (error instanceof SyntaxError) {
    return NextResponse.json({ detail: "Invalid JSON body." }, { status: 400 });
  }

  return null;
}

export function toCoreErrorResponse(error: unknown) {
  const invalidJson = parseInvalidJson(error);

  if (invalidJson) {
    return invalidJson;
  }

  if (error instanceof ConfigurationError) {
    return NextResponse.json(
      { detail: `Configuration error: ${error.message}` },
      { status: 500 },
    );
  }

  if (error instanceof CoreRequestError) {
    const payload =
      typeof error.payload === "string"
        ? { detail: error.payload }
        : error.payload ?? { detail: error.message };

    return NextResponse.json(payload, { status: error.status });
  }

  return NextResponse.json(
    { detail: "Unexpected route handler failure." },
    { status: 500 },
  );
}

export async function proxyCoreGet<T>(path: string) {
  try {
    const response = await coreRequest<T>("GET", path);
    return NextResponse.json(response.data, { status: response.status });
  } catch (error) {
    return toCoreErrorResponse(error);
  }
}

export async function proxyCorePost<T>(path: string, request: Request) {
  try {
    const body = await request.json();
    const response = await coreRequest<T>("POST", path, body);
    return NextResponse.json(response.data, { status: response.status });
  } catch (error) {
    return toCoreErrorResponse(error);
  }
}
