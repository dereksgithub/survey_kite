import type { SurveyResponse } from "@/lib/core/types";
import { proxyCorePost } from "@/lib/core/route-handlers";

export async function POST(request: Request) {
  return proxyCorePost<SurveyResponse>("/v1/surveys/validate", request);
}
