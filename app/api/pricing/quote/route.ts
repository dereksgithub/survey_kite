import type { PricingQuoteResponse } from "@/lib/core/types";
import { proxyCorePost } from "@/lib/core/route-handlers";

export async function POST(request: Request) {
  return proxyCorePost<PricingQuoteResponse>("/v1/pricing/quote", request);
}
