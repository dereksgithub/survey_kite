import type { CoreHealthResponse } from "@/lib/core/types";
import { proxyCoreGet } from "@/lib/core/route-handlers";

export async function GET() {
  return proxyCoreGet<CoreHealthResponse>("/v1/health");
}
