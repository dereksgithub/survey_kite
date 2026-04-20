export const surveyPurposes = [
  "commercial",
  "academic",
  "policy",
  "agent_decision",
  "personal",
] as const;

export const questionTypes = [
  "multiple_choice",
  "likert",
  "open_text",
  "numeric",
  "ranking",
  "matrix",
  "binary",
] as const;

export const creatorTiers = [
  "pilot",
  "academic",
  "public_sector",
  "standard",
  "self_serve_agent",
] as const;

export const geographicSpecificities = [
  "country",
  "region",
  "city",
  "postcode",
  "h3_cell",
] as const;

export const eligibilityRuleTypes = [
  "demographic",
  "geographic",
  "behavioural",
  "reputation",
] as const;

export const eligibilityOperators = [
  "eq",
  "neq",
  "gt",
  "gte",
  "lt",
  "lte",
  "in",
  "not_in",
  "contains",
  "within_radius",
] as const;

export type SurveyPurpose = (typeof surveyPurposes)[number];
export type QuestionType = (typeof questionTypes)[number];
export type CreatorTier = (typeof creatorTiers)[number];
export type GeographicSpecificity = (typeof geographicSpecificities)[number];
export type EligibilityRuleType = (typeof eligibilityRuleTypes)[number];
export type EligibilityOperator = (typeof eligibilityOperators)[number];

export interface CoreHealthResponse extends Record<string, unknown> {
  status: string;
  version?: string;
}

export interface PricingQuoteRequest {
  base_rate: string;
  currency: string;
  creator_tier: CreatorTier;
  estimated_duration_seconds: number;
  reference_pool_size: number;
  matching_pool_size: number;
  min_quality_score: string;
  deadline: string;
  geographic_specificity: GeographicSpecificity;
  reputation_floor: string;
  human_participation: boolean;
}

export interface PricingQuoteResponse extends Record<string, unknown> {
  response_price: string;
  platform_fee: string;
  total_creator_cost: string;
  currency: string;
  factors?: Record<string, unknown>;
}

export interface SurveyQuestionInput {
  prompt: string;
  question_type: QuestionType;
  sequence: number;
  required: boolean;
  config: Record<string, unknown>;
  is_attention_check: boolean;
}

export interface EligibilityRuleInput {
  rule_type: EligibilityRuleType;
  field: string;
  operator: EligibilityOperator;
  value: unknown;
  is_hard_constraint: boolean;
}

export interface SurveyCreateRequest {
  creator_profile_id: string;
  title: string;
  description: string;
  domain: string;
  purpose: SurveyPurpose;
  target_response_count: number;
  price_per_response: string;
  currency: string;
  rail: string;
  total_budget: string;
  min_quality_score: string;
  estimated_duration_seconds: number;
  language: string;
  questions: SurveyQuestionInput[];
  eligibility_rules: EligibilityRuleInput[];
  deadline: string;
  ethics_clearance_ref: string | null;
}

export interface SurveyResponse extends Partial<SurveyCreateRequest> {
  id: string;
  status?: string;
  created_at?: string;
  updated_at?: string;
  questions?: Array<SurveyQuestionInput & { id?: string }>;
  eligibility_rules?: Array<EligibilityRuleInput & { id?: string }>;
  [key: string]: unknown;
}

export interface SurveyReportResponse extends Record<string, unknown> {
  survey_id?: string;
  status?: string;
  target_response_count?: number;
  collected_response_count?: number;
  completion_rate?: number | string;
  spend_to_date?: string;
  remaining_budget?: string;
  average_quality_score?: number | string;
  ethics_summary?: string | Record<string, unknown>;
  routing_summary?: string | Record<string, unknown>;
}

export interface CoreValidationIssueRaw {
  loc?: Array<string | number>;
  msg?: string;
  type?: string;
  [key: string]: unknown;
}

export interface CoreErrorPayload extends Record<string, unknown> {
  detail?: string | CoreValidationIssueRaw[] | Record<string, unknown>;
}
