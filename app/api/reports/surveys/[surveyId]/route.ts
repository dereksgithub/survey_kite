import type { SurveyReportResponse } from "@/lib/core/types";
import { proxyCoreGet } from "@/lib/core/route-handlers";

export async function GET(
  _request: Request,
  context: { params: Promise<{ surveyId: string }> },
) {
  const { surveyId } = await context.params;
  return proxyCoreGet<SurveyReportResponse>(`/v1/reports/surveys/${surveyId}`);
}
