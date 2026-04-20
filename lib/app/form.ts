import type {
  CreatorTier,
  EligibilityOperator,
  EligibilityRuleInput,
  EligibilityRuleType,
  GeographicSpecificity,
  PricingQuoteRequest,
  QuestionType,
  SurveyCreateRequest,
  SurveyPurpose,
  SurveyQuestionInput,
} from "@/lib/core/types";

export interface SurveyQuestionDraft {
  prompt: string;
  questionType: QuestionType;
  required: boolean;
  isAttentionCheck: boolean;
  optionsText: string;
  matrixRowsText: string;
  matrixColumnsText: string;
}

export interface EligibilityRuleDraft {
  ruleType: EligibilityRuleType;
  field: string;
  operator: EligibilityOperator;
  valueText: string;
  isHardConstraint: boolean;
}

export interface CreatorSurveyFormState {
  creatorProfileId: string;
  title: string;
  description: string;
  domain: string;
  purpose: SurveyPurpose;
  targetResponseCount: string;
  pricePerResponse: string;
  currency: string;
  rail: string;
  totalBudget: string;
  minQualityScore: string;
  estimatedDurationSeconds: string;
  language: string;
  deadlineLocal: string;
  ethicsClearanceRef: string;
  creatorTier: CreatorTier;
  baseRate: string;
  referencePoolSize: string;
  matchingPoolSize: string;
  geographicSpecificity: GeographicSpecificity;
  reputationFloor: string;
  humanParticipation: boolean;
  questions: SurveyQuestionDraft[];
  eligibilityRules: EligibilityRuleDraft[];
}

export const defaultLikertOptions = [
  "Strongly disagree",
  "Disagree",
  "Neutral",
  "Agree",
  "Strongly agree",
];

export const defaultQuestionDraft = (): SurveyQuestionDraft => ({
  prompt: "How do you commute to work?",
  questionType: "multiple_choice",
  required: true,
  isAttentionCheck: false,
  optionsText: "train\nbus\ncar\nbicycle\nwalk",
  matrixRowsText: "",
  matrixColumnsText: "",
});

export const defaultEligibilityRuleDraft = (): EligibilityRuleDraft => ({
  ruleType: "demographic",
  field: "employment_status",
  operator: "in",
  valueText: "employed, self_employed",
  isHardConstraint: true,
});

export interface CreatorFormDefaults {
  creatorProfileId?: string;
  currency?: string;
  rail?: string;
  language?: string;
  deadlineLocal?: string;
}

function computeDefaultDeadlineLocal(daysAhead = 14, now: Date = new Date()) {
  const target = new Date(now.getTime() + daysAhead * 24 * 60 * 60 * 1000);
  const year = target.getFullYear();
  const month = String(target.getMonth() + 1).padStart(2, "0");
  const day = String(target.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}T23:59`;
}

export function createInitialCreatorSurveyFormState(
  overrides: CreatorFormDefaults = {},
): CreatorSurveyFormState {
  return {
    creatorProfileId: overrides.creatorProfileId ?? "prf_creator_01",
    title: "Urban commute preferences",
    description:
      "Understand how employed commuters choose transport modes for weekday travel.",
    domain: "transport",
    purpose: "commercial",
    targetResponseCount: "50",
    pricePerResponse: "1.50",
    currency: overrides.currency ?? "USDC",
    rail: overrides.rail ?? "kite",
    totalBudget: "75.00",
    minQualityScore: "0.70",
    estimatedDurationSeconds: "180",
    language: overrides.language ?? "en",
    deadlineLocal: overrides.deadlineLocal ?? computeDefaultDeadlineLocal(),
    ethicsClearanceRef: "",
    creatorTier: "standard",
    baseRate: "0.72",
    referencePoolSize: "1000",
    matchingPoolSize: "80",
    geographicSpecificity: "country",
    reputationFloor: "0.60",
    humanParticipation: true,
    questions: [defaultQuestionDraft()],
    eligibilityRules: [defaultEligibilityRuleDraft()],
  };
}

export const initialCreatorSurveyFormState: CreatorSurveyFormState =
  createInitialCreatorSurveyFormState();

function clampFractional(value: string, scale: number) {
  const [whole, fractional = ""] = value.split(".");
  return `${whole}.${fractional.padEnd(scale, "0").slice(0, scale)}`;
}

export function normalizeDecimalInput(value: string, scale = 2) {
  const trimmed = value.trim();

  if (!trimmed) {
    return "";
  }

  const normalized = trimmed.startsWith(".") ? `0${trimmed}` : trimmed;

  if (!/^-?\d+(\.\d+)?$/.test(normalized)) {
    return normalized;
  }

  if (!normalized.includes(".")) {
    return `${normalized}.${"0".repeat(scale)}`;
  }

  return clampFractional(normalized, scale);
}

function decimalStringToCents(value: string) {
  const normalized = normalizeDecimalInput(value, 2) || "0.00";
  const [whole, fractional = "00"] = normalized.split(".");
  return Number.parseInt(whole, 10) * 100 + Number.parseInt(fractional.slice(0, 2), 10);
}

function centsToDecimalString(value: number) {
  const sign = value < 0 ? "-" : "";
  const absolute = Math.abs(value);
  const whole = Math.trunc(absolute / 100);
  const fractional = String(absolute % 100).padStart(2, "0");
  return `${sign}${whole}.${fractional}`;
}

export function multiplyMoney(amount: string, multiplier: string) {
  const count = Number.parseInt(multiplier || "0", 10);
  const cents = decimalStringToCents(amount);
  return centsToDecimalString(cents * count);
}

export function toUtcIsoString(value: string) {
  return new Date(value).toISOString();
}

function splitList(value: string) {
  return value
    .split(/\n|,/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function parseRuleValue(value: string, operator: EligibilityOperator) {
  const listOperators = new Set<EligibilityOperator>(["in", "not_in"]);

  if (listOperators.has(operator)) {
    return splitList(value);
  }

  if (/^-?\d+(\.\d+)?$/.test(value.trim())) {
    return Number(value);
  }

  return value.trim();
}

export function buildQuestionConfig(question: SurveyQuestionDraft) {
  if (question.questionType === "open_text" || question.questionType === "numeric") {
    return {};
  }

  if (question.questionType === "matrix") {
    const rows = splitList(question.matrixRowsText);
    const columns = splitList(question.matrixColumnsText);

    if (rows.length === 0 || columns.length === 0) {
      throw new Error("Matrix questions require at least one row and one column.");
    }

    return { rows, columns };
  }

  const options =
    question.questionType === "likert" && !question.optionsText.trim()
      ? defaultLikertOptions
      : splitList(question.optionsText);

  if (options.length < 2) {
    throw new Error("Choice-based questions require at least two options.");
  }

  return { options };
}

export function buildPricingQuotePayload(
  form: CreatorSurveyFormState,
): PricingQuoteRequest {
  return {
    base_rate: normalizeDecimalInput(form.baseRate),
    currency: form.currency,
    creator_tier: form.creatorTier,
    estimated_duration_seconds: Number(form.estimatedDurationSeconds),
    reference_pool_size: Number(form.referencePoolSize),
    matching_pool_size: Number(form.matchingPoolSize),
    min_quality_score: normalizeDecimalInput(form.minQualityScore),
    deadline: toUtcIsoString(form.deadlineLocal),
    geographic_specificity: form.geographicSpecificity,
    reputation_floor: normalizeDecimalInput(form.reputationFloor),
    human_participation: form.humanParticipation,
  };
}

function buildQuestions(questions: SurveyQuestionDraft[]): SurveyQuestionInput[] {
  if (questions.length === 0) {
    throw new Error("Add at least one question before validating the survey.");
  }

  return questions.map((question, index) => ({
    prompt: question.prompt.trim(),
    question_type: question.questionType,
    sequence: index + 1,
    required: question.required,
    config: buildQuestionConfig(question),
    is_attention_check: question.isAttentionCheck,
  }));
}

function buildEligibilityRules(
  rules: EligibilityRuleDraft[],
): EligibilityRuleInput[] {
  return rules
    .filter((rule) => rule.field.trim() && rule.valueText.trim())
    .map((rule) => ({
      rule_type: rule.ruleType,
      field: rule.field.trim(),
      operator: rule.operator,
      value: parseRuleValue(rule.valueText, rule.operator),
      is_hard_constraint: rule.isHardConstraint,
    }));
}

export function buildSurveyCreatePayload(
  form: CreatorSurveyFormState,
): SurveyCreateRequest {
  const fallbackBudget = multiplyMoney(
    form.pricePerResponse || "0",
    form.targetResponseCount || "0",
  );

  return {
    creator_profile_id: form.creatorProfileId.trim(),
    title: form.title.trim(),
    description: form.description.trim(),
    domain: form.domain.trim(),
    purpose: form.purpose,
    target_response_count: Number(form.targetResponseCount),
    price_per_response: normalizeDecimalInput(form.pricePerResponse),
    currency: form.currency,
    rail: form.rail.trim(),
    total_budget: normalizeDecimalInput(form.totalBudget) || fallbackBudget,
    min_quality_score: normalizeDecimalInput(form.minQualityScore),
    estimated_duration_seconds: Number(form.estimatedDurationSeconds),
    language: form.language.trim(),
    questions: buildQuestions(form.questions),
    eligibility_rules: buildEligibilityRules(form.eligibilityRules),
    deadline: toUtcIsoString(form.deadlineLocal),
    ethics_clearance_ref: form.ethicsClearanceRef.trim() || null,
  };
}
