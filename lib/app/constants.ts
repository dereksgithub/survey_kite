import {
  creatorTiers,
  eligibilityOperators,
  eligibilityRuleTypes,
  geographicSpecificities,
  questionTypes,
  surveyPurposes,
} from "@/lib/core/types";

export const purposeOptions = [...surveyPurposes];
export const questionTypeOptions = [...questionTypes];
export const creatorTierOptions = [...creatorTiers];
export const geographicSpecificityOptions = [...geographicSpecificities];
export const eligibilityRuleTypeOptions = [...eligibilityRuleTypes];
export const eligibilityOperatorOptions = [...eligibilityOperators];

export const demoPrinciples = [
  "Price survey demand before launch with a transparent factor breakdown.",
  "Validate creator drafts against the live core contract before publication.",
  "Surface reports and raw API traces so the demo stays judge-friendly.",
];
