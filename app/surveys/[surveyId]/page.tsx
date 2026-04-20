import { ReportDashboard } from "@/components/report-dashboard";

export default async function SurveyReportPage({
  params,
}: {
  params: Promise<{ surveyId: string }>;
}) {
  const { surveyId } = await params;
  return <ReportDashboard surveyId={surveyId} />;
}
