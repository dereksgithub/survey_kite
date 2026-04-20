"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

import { ApiTracePanel } from "@/components/api-trace-panel";
import { browserJsonRequest, type ApiTraceEntry } from "@/lib/app/fetcher";
import {
  creatorTierOptions,
  demoPrinciples,
  eligibilityOperatorOptions,
  eligibilityRuleTypeOptions,
  geographicSpecificityOptions,
  purposeOptions,
  questionTypeOptions,
} from "@/lib/app/constants";
import {
  buildPricingQuotePayload,
  buildSurveyCreatePayload,
  createInitialCreatorSurveyFormState,
  defaultEligibilityRuleDraft,
  defaultQuestionDraft,
  multiplyMoney,
  type CreatorFormDefaults,
  type CreatorSurveyFormState,
} from "@/lib/app/form";
import { CoreRequestError, getIssuesForPath, type NormalizedCoreIssue } from "@/lib/core/errors";
import type {
  CoreHealthResponse,
  PricingQuoteResponse,
  SurveyResponse,
} from "@/lib/core/types";

function FieldErrors({ issues }: { issues: NormalizedCoreIssue[] }) {
  if (issues.length === 0) {
    return null;
  }

  return (
    <ul className="field-errors" role="list">
      {issues.map((issue) => (
        <li key={`${issue.path}-${issue.message}`}>{issue.message}</li>
      ))}
    </ul>
  );
}

function InlineField({
  label,
  hint,
  children,
  issues,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  issues: NormalizedCoreIssue[];
}) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {hint ? <span className="field-hint">{hint}</span> : null}
      {children}
      <FieldErrors issues={issues} />
    </label>
  );
}

function localIssuesFromError(error: unknown): NormalizedCoreIssue[] {
  if (error instanceof CoreRequestError) {
    return error.normalized.issues;
  }

  if (error instanceof Error) {
    return [{ path: "general", message: error.message }];
  }

  return [{ path: "general", message: "Unexpected client-side error." }];
}

function generalMessage(error: unknown) {
  if (error instanceof CoreRequestError) {
    return error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Unexpected error.";
}

function nextQuestionLabel(index: number) {
  return `Question ${index + 1}`;
}

interface CreatorExperienceProps {
  defaults?: CreatorFormDefaults;
}

export function CreatorExperience({ defaults }: CreatorExperienceProps = {}) {
  const router = useRouter();
  const [form, setForm] = useState<CreatorSurveyFormState>(() =>
    createInitialCreatorSurveyFormState(defaults),
  );
  const [traces, setTraces] = useState<ApiTraceEntry[]>([]);
  const [health, setHealth] = useState<CoreHealthResponse | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);
  const [quote, setQuote] = useState<PricingQuoteResponse | null>(null);
  const [validationMessage, setValidationMessage] = useState<string | null>(null);
  const [validationIssues, setValidationIssues] = useState<NormalizedCoreIssue[]>([]);
  const [busyStage, setBusyStage] = useState<string | null>(null);
  const [generalIssue, setGeneralIssue] = useState<string | null>(null);

  const recommendedBudget = multiplyMoney(
    form.pricePerResponse || "0",
    form.targetResponseCount || "0",
  );

  function recordTrace(entry: ApiTraceEntry) {
    setTraces((current) => [entry, ...current].slice(0, 12));
  }

  function resetErrors() {
    setValidationMessage(null);
    setValidationIssues([]);
    setGeneralIssue(null);
  }

  function updateForm<K extends keyof CreatorSurveyFormState>(
    key: K,
    value: CreatorSurveyFormState[K],
  ) {
    resetErrors();
    setForm((current) => ({ ...current, [key]: value }));
  }

  function updateQuestion(
    index: number,
    patch: Partial<CreatorSurveyFormState["questions"][number]>,
  ) {
    resetErrors();
    setForm((current) => ({
      ...current,
      questions: current.questions.map((question, questionIndex) =>
        questionIndex === index ? { ...question, ...patch } : question,
      ),
    }));
  }

  function updateRule(
    index: number,
    patch: Partial<CreatorSurveyFormState["eligibilityRules"][number]>,
  ) {
    resetErrors();
    setForm((current) => ({
      ...current,
      eligibilityRules: current.eligibilityRules.map((rule, ruleIndex) =>
        ruleIndex === index ? { ...rule, ...patch } : rule,
      ),
    }));
  }

  async function handleHealthCheck() {
    setBusyStage("health");
    setGeneralIssue(null);
    setHealthError(null);

    try {
      const response = await browserJsonRequest<CoreHealthResponse>(
        "GET",
        "/api/health",
        undefined,
        recordTrace,
      );
      setHealth(response);
    } catch (error) {
      const message = generalMessage(error);
      setHealth(null);
      setHealthError(message);
      setGeneralIssue(message);
    } finally {
      setBusyStage(null);
    }
  }

  async function handleQuote() {
    setBusyStage("quote");
    resetErrors();

    try {
      const payload = buildPricingQuotePayload(form);
      const response = await browserJsonRequest<PricingQuoteResponse>(
        "POST",
        "/api/pricing/quote",
        payload,
        recordTrace,
      );
      setQuote(response);
    } catch (error) {
      setGeneralIssue(generalMessage(error));
      setValidationIssues(localIssuesFromError(error));
    } finally {
      setBusyStage(null);
    }
  }

  async function handleValidate() {
    setBusyStage("validate");
    resetErrors();

    try {
      const payload = buildSurveyCreatePayload(form);
      await browserJsonRequest<SurveyResponse>(
        "POST",
        "/api/surveys/validate",
        payload,
        recordTrace,
      );
      setValidationMessage("Draft accepted by the core. The survey is ready to publish.");
    } catch (error) {
      setValidationMessage(generalMessage(error));
      setValidationIssues(localIssuesFromError(error));
    } finally {
      setBusyStage(null);
    }
  }

  async function handleCreate() {
    setBusyStage("create");
    resetErrors();

    try {
      const payload = buildSurveyCreatePayload(form);
      const response = await browserJsonRequest<SurveyResponse>(
        "POST",
        "/api/surveys",
        payload,
        recordTrace,
      );
      router.push(`/surveys/${response.id}`);
    } catch (error) {
      setValidationMessage(generalMessage(error));
      setValidationIssues(localIssuesFromError(error));
    } finally {
      setBusyStage(null);
    }
  }

  const stepState = {
    health: health?.status === "ok",
    quote: Boolean(quote),
    validate: Boolean(validationMessage && validationIssues.length === 0),
  };

  return (
    <main className="page-shell">
      <section className="page-header">
        <div>
          <p className="eyebrow">Creator-side MVP</p>
          <h1>Build, price, validate, and publish a live survey against the core.</h1>
          <p className="lede">
            SurveyKite public v1 stays narrow on purpose. This route packages the hackathon
            story into a clean creator flow with live HTTP traces and zero client-side
            secrets.
          </p>
        </div>
        <div className="header-actions">
          <Link className="ghost-link" href="/">
            Return to landing page
          </Link>
          <span className="status-pill">
            {healthError
              ? "Core unreachable"
              : health?.status === "ok"
                ? "Core reachable"
                : "Core not checked"}
          </span>
        </div>
      </section>

      <section className="wizard-layout">
        <aside className="step-rail">
          <div className="section-card">
            <p className="eyebrow">Flow</p>
            <ol className="step-list">
              <li className={stepState.health ? "step-complete" : ""}>1. Confirm health</li>
              <li className={stepState.quote ? "step-complete" : ""}>2. Price the survey</li>
              <li>3. Refine the draft</li>
              <li className={stepState.validate ? "step-complete" : ""}>
                4. Validate against core rules
              </li>
              <li>5. Publish and inspect report</li>
            </ol>
          </div>
          <div className="section-card">
            <p className="eyebrow">Demo angle</p>
            <ul className="principles-list">
              {demoPrinciples.map((principle) => (
                <li key={principle}>{principle}</li>
              ))}
            </ul>
          </div>
        </aside>

        <div className="wizard-content">
          <section className="section-card">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Step 1</p>
                <h2>Core status</h2>
              </div>
              <button
                className="button"
                disabled={busyStage === "health"}
                onClick={handleHealthCheck}
                type="button"
              >
                {busyStage === "health" ? "Checking..." : "Check core health"}
              </button>
            </div>
            <p className="section-copy">
              Health is proxied through the app server so the browser never sees the core
              credentials.
            </p>
            {health ? (
              <div className="response-chip-row">
                {Object.entries(health).map(([key, value]) => (
                  <span className="response-chip" key={key}>
                    {key}: {String(value)}
                  </span>
                ))}
              </div>
            ) : null}
            {healthError ? (
              <div className="callout callout-danger">
                <p>{healthError}</p>
                <p className="section-copy">
                  Confirm <code>surveykite-core</code> is running and that
                  <code> SURVEYKITE_CORE_URL</code> points at it. Pricing, validation, and
                  publish will all fail until the core responds.
                </p>
              </div>
            ) : null}
          </section>

          <section className="section-card">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Step 2</p>
                <h2>Pricing quote</h2>
              </div>
              <button
                className="button"
                disabled={busyStage === "quote"}
                onClick={handleQuote}
                type="button"
              >
                {busyStage === "quote" ? "Requesting..." : "Request pricing quote"}
              </button>
            </div>
            <div className="form-grid">
              <InlineField
                label="Base rate"
                hint="String-backed decimal used by the pricing engine."
                issues={getIssuesForPath(validationIssues, ["base_rate"])}
              >
                <input
                  className="text-input"
                  onChange={(event) => updateForm("baseRate", event.target.value)}
                  value={form.baseRate}
                />
              </InlineField>
              <InlineField
                label="Creator tier"
                issues={getIssuesForPath(validationIssues, ["creator_tier"])}
              >
                <select
                  className="select-input"
                  onChange={(event) =>
                    updateForm(
                      "creatorTier",
                      event.target.value as CreatorSurveyFormState["creatorTier"],
                    )
                  }
                  value={form.creatorTier}
                >
                  {creatorTierOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </InlineField>
              <InlineField
                label="Reference pool"
                issues={getIssuesForPath(validationIssues, ["reference_pool_size"])}
              >
                <input
                  className="text-input"
                  onChange={(event) => updateForm("referencePoolSize", event.target.value)}
                  value={form.referencePoolSize}
                />
              </InlineField>
              <InlineField
                label="Matching pool"
                issues={getIssuesForPath(validationIssues, ["matching_pool_size"])}
              >
                <input
                  className="text-input"
                  onChange={(event) => updateForm("matchingPoolSize", event.target.value)}
                  value={form.matchingPoolSize}
                />
              </InlineField>
              <InlineField
                label="Geographic specificity"
                issues={getIssuesForPath(validationIssues, ["geographic_specificity"])}
              >
                <select
                  className="select-input"
                  onChange={(event) =>
                    updateForm(
                      "geographicSpecificity",
                      event.target.value as CreatorSurveyFormState["geographicSpecificity"],
                    )
                  }
                  value={form.geographicSpecificity}
                >
                  {geographicSpecificityOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </InlineField>
              <InlineField
                label="Reputation floor"
                issues={getIssuesForPath(validationIssues, ["reputation_floor"])}
              >
                <input
                  className="text-input"
                  onChange={(event) => updateForm("reputationFloor", event.target.value)}
                  value={form.reputationFloor}
                />
              </InlineField>
            </div>
            {quote ? (
              <div className="metric-grid">
                <article className="metric-card">
                  <p>Response price</p>
                  <strong>{quote.response_price}</strong>
                </article>
                <article className="metric-card">
                  <p>Platform fee</p>
                  <strong>{quote.platform_fee}</strong>
                </article>
                <article className="metric-card">
                  <p>Total creator cost</p>
                  <strong>{quote.total_creator_cost}</strong>
                </article>
                <article className="metric-card">
                  <p>Currency</p>
                  <strong>{quote.currency}</strong>
                </article>
              </div>
            ) : null}
            {quote?.factors ? (
              <pre className="json-block">{JSON.stringify(quote.factors, null, 2)}</pre>
            ) : null}
          </section>

          <section className="section-card">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Step 3</p>
                <h2>Survey draft</h2>
              </div>
              <span className="status-pill">Budget floor {recommendedBudget}</span>
            </div>
            <div className="form-grid two-column">
              <InlineField
                label="Creator profile"
                issues={getIssuesForPath(validationIssues, ["creator_profile_id"])}
              >
                <input
                  className="text-input"
                  onChange={(event) => updateForm("creatorProfileId", event.target.value)}
                  value={form.creatorProfileId}
                />
              </InlineField>
              <InlineField
                label="Domain"
                issues={getIssuesForPath(validationIssues, ["domain"])}
              >
                <input
                  className="text-input"
                  onChange={(event) => updateForm("domain", event.target.value)}
                  value={form.domain}
                />
              </InlineField>
              <InlineField
                label="Title"
                issues={getIssuesForPath(validationIssues, ["title"])}
              >
                <input
                  className="text-input"
                  onChange={(event) => updateForm("title", event.target.value)}
                  value={form.title}
                />
              </InlineField>
              <InlineField
                label="Purpose"
                issues={getIssuesForPath(validationIssues, ["purpose"])}
              >
                <select
                  className="select-input"
                  onChange={(event) =>
                    updateForm(
                      "purpose",
                      event.target.value as CreatorSurveyFormState["purpose"],
                    )
                  }
                  value={form.purpose}
                >
                  {purposeOptions.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </InlineField>
              <InlineField
                label="Description"
                issues={getIssuesForPath(validationIssues, ["description"])}
              >
                <textarea
                  className="text-area"
                  onChange={(event) => updateForm("description", event.target.value)}
                  rows={4}
                  value={form.description}
                />
              </InlineField>
              <InlineField
                label="Deadline"
                hint="Browser-local input converted to UTC ISO before sending."
                issues={getIssuesForPath(validationIssues, ["deadline"])}
              >
                <input
                  className="text-input"
                  onChange={(event) => updateForm("deadlineLocal", event.target.value)}
                  type="datetime-local"
                  value={form.deadlineLocal}
                />
              </InlineField>
              <InlineField
                label="Target response count"
                issues={getIssuesForPath(validationIssues, ["target_response_count"])}
              >
                <input
                  className="text-input"
                  onChange={(event) => updateForm("targetResponseCount", event.target.value)}
                  value={form.targetResponseCount}
                />
              </InlineField>
              <InlineField
                label="Price per response"
                issues={getIssuesForPath(validationIssues, ["price_per_response"])}
              >
                <input
                  className="text-input"
                  onChange={(event) => updateForm("pricePerResponse", event.target.value)}
                  value={form.pricePerResponse}
                />
              </InlineField>
              <InlineField
                label="Total budget"
                hint={`Leave as-is or tune above the floor suggestion of ${recommendedBudget}.`}
                issues={getIssuesForPath(validationIssues, ["total_budget"])}
              >
                <input
                  className="text-input"
                  onChange={(event) => updateForm("totalBudget", event.target.value)}
                  value={form.totalBudget}
                />
              </InlineField>
              <InlineField
                label="Minimum quality score"
                issues={getIssuesForPath(validationIssues, ["min_quality_score"])}
              >
                <input
                  className="text-input"
                  onChange={(event) => updateForm("minQualityScore", event.target.value)}
                  value={form.minQualityScore}
                />
              </InlineField>
              <InlineField
                label="Estimated duration (seconds)"
                issues={getIssuesForPath(validationIssues, ["estimated_duration_seconds"])}
              >
                <input
                  className="text-input"
                  onChange={(event) =>
                    updateForm("estimatedDurationSeconds", event.target.value)
                  }
                  value={form.estimatedDurationSeconds}
                />
              </InlineField>
              <InlineField
                label="Language"
                issues={getIssuesForPath(validationIssues, ["language"])}
              >
                <input
                  className="text-input"
                  onChange={(event) => updateForm("language", event.target.value)}
                  value={form.language}
                />
              </InlineField>
              <InlineField
                label="Currency"
                issues={getIssuesForPath(validationIssues, ["currency"])}
              >
                <input
                  className="text-input"
                  onChange={(event) => updateForm("currency", event.target.value)}
                  value={form.currency}
                />
              </InlineField>
              <InlineField
                label="Rail"
                issues={getIssuesForPath(validationIssues, ["rail"])}
              >
                <input
                  className="text-input"
                  onChange={(event) => updateForm("rail", event.target.value)}
                  value={form.rail}
                />
              </InlineField>
              <InlineField
                label="Ethics clearance reference"
                hint="Optional for the creator-side MVP."
                issues={getIssuesForPath(validationIssues, ["ethics_clearance_ref"])}
              >
                <input
                  className="text-input"
                  onChange={(event) => updateForm("ethicsClearanceRef", event.target.value)}
                  value={form.ethicsClearanceRef}
                />
              </InlineField>
            </div>

            <div className="stack">
              <div className="section-heading">
                <h3>Questions</h3>
                <button
                  className="ghost-button"
                  onClick={() =>
                    updateForm("questions", [...form.questions, defaultQuestionDraft()])
                  }
                  type="button"
                >
                  Add question
                </button>
              </div>
              {form.questions.map((question, index) => (
                <article className="embedded-card" key={`${question.prompt}-${index}`}>
                  <div className="embedded-card-header">
                    <h4>{nextQuestionLabel(index)}</h4>
                    {form.questions.length > 1 ? (
                      <button
                        className="ghost-button"
                        onClick={() =>
                          updateForm(
                            "questions",
                            form.questions.filter((_, questionIndex) => questionIndex !== index),
                          )
                        }
                        type="button"
                      >
                        Remove
                      </button>
                    ) : null}
                  </div>
                  <div className="form-grid">
                    <InlineField
                      label="Prompt"
                      issues={getIssuesForPath(validationIssues, [`questions.${index}.prompt`, `questions.${index}`])}
                    >
                      <input
                        className="text-input"
                        onChange={(event) =>
                          updateQuestion(index, { prompt: event.target.value })
                        }
                        value={question.prompt}
                      />
                    </InlineField>
                    <InlineField
                      label="Question type"
                      issues={getIssuesForPath(validationIssues, [
                        `questions.${index}.question_type`,
                        `questions.${index}.config`,
                        `questions.${index}`,
                      ])}
                    >
                      <select
                        className="select-input"
                        onChange={(event) =>
                          updateQuestion(index, {
                            questionType: event.target.value as CreatorSurveyFormState["questions"][number]["questionType"],
                          })
                        }
                        value={question.questionType}
                      >
                        {questionTypeOptions.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </InlineField>
                    <InlineField
                      label="Options"
                      hint="Use new lines or commas. Matrix questions use the row and column fields instead."
                      issues={getIssuesForPath(validationIssues, [
                        `questions.${index}.config.options`,
                        `questions.${index}.config`,
                      ])}
                    >
                      <textarea
                        className="text-area"
                        onChange={(event) =>
                          updateQuestion(index, { optionsText: event.target.value })
                        }
                        rows={4}
                        value={question.optionsText}
                      />
                    </InlineField>
                    <InlineField
                      label="Matrix rows"
                      issues={getIssuesForPath(validationIssues, [
                        `questions.${index}.config.rows`,
                        `questions.${index}.config`,
                      ])}
                    >
                      <textarea
                        className="text-area"
                        onChange={(event) =>
                          updateQuestion(index, { matrixRowsText: event.target.value })
                        }
                        rows={3}
                        value={question.matrixRowsText}
                      />
                    </InlineField>
                    <InlineField
                      label="Matrix columns"
                      issues={getIssuesForPath(validationIssues, [
                        `questions.${index}.config.columns`,
                        `questions.${index}.config`,
                      ])}
                    >
                      <textarea
                        className="text-area"
                        onChange={(event) =>
                          updateQuestion(index, { matrixColumnsText: event.target.value })
                        }
                        rows={3}
                        value={question.matrixColumnsText}
                      />
                    </InlineField>
                  </div>
                  <div className="checkbox-row">
                    <label>
                      <input
                        checked={question.required}
                        onChange={(event) =>
                          updateQuestion(index, { required: event.target.checked })
                        }
                        type="checkbox"
                      />
                      Required
                    </label>
                    <label>
                      <input
                        checked={question.isAttentionCheck}
                        onChange={(event) =>
                          updateQuestion(index, {
                            isAttentionCheck: event.target.checked,
                          })
                        }
                        type="checkbox"
                      />
                      Attention check
                    </label>
                  </div>
                </article>
              ))}
            </div>

            <div className="stack">
              <div className="section-heading">
                <h3>Eligibility rules</h3>
                <button
                  className="ghost-button"
                  onClick={() =>
                    updateForm("eligibilityRules", [
                      ...form.eligibilityRules,
                      defaultEligibilityRuleDraft(),
                    ])
                  }
                  type="button"
                >
                  Add rule
                </button>
              </div>
              {form.eligibilityRules.map((rule, index) => (
                <article className="embedded-card" key={`${rule.field}-${index}`}>
                  <div className="embedded-card-header">
                    <h4>Rule {index + 1}</h4>
                    {form.eligibilityRules.length > 1 ? (
                      <button
                        className="ghost-button"
                        onClick={() =>
                          updateForm(
                            "eligibilityRules",
                            form.eligibilityRules.filter((_, ruleIndex) => ruleIndex !== index),
                          )
                        }
                        type="button"
                      >
                        Remove
                      </button>
                    ) : null}
                  </div>
                  <div className="form-grid">
                    <InlineField
                      label="Rule type"
                      issues={getIssuesForPath(validationIssues, [
                        `eligibility_rules.${index}.rule_type`,
                      ])}
                    >
                      <select
                        className="select-input"
                        onChange={(event) =>
                          updateRule(index, {
                            ruleType: event.target.value as CreatorSurveyFormState["eligibilityRules"][number]["ruleType"],
                          })
                        }
                        value={rule.ruleType}
                      >
                        {eligibilityRuleTypeOptions.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </InlineField>
                    <InlineField
                      label="Field"
                      issues={getIssuesForPath(validationIssues, [`eligibility_rules.${index}.field`])}
                    >
                      <input
                        className="text-input"
                        onChange={(event) => updateRule(index, { field: event.target.value })}
                        value={rule.field}
                      />
                    </InlineField>
                    <InlineField
                      label="Operator"
                      issues={getIssuesForPath(validationIssues, [
                        `eligibility_rules.${index}.operator`,
                      ])}
                    >
                      <select
                        className="select-input"
                        onChange={(event) =>
                          updateRule(index, {
                            operator: event.target.value as CreatorSurveyFormState["eligibilityRules"][number]["operator"],
                          })
                        }
                        value={rule.operator}
                      >
                        {eligibilityOperatorOptions.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    </InlineField>
                    <InlineField
                      label="Value"
                      hint="Lists can use commas."
                      issues={getIssuesForPath(validationIssues, [`eligibility_rules.${index}.value`])}
                    >
                      <input
                        className="text-input"
                        onChange={(event) =>
                          updateRule(index, { valueText: event.target.value })
                        }
                        value={rule.valueText}
                      />
                    </InlineField>
                  </div>
                  <div className="checkbox-row">
                    <label>
                      <input
                        checked={rule.isHardConstraint}
                        onChange={(event) =>
                          updateRule(index, { isHardConstraint: event.target.checked })
                        }
                        type="checkbox"
                      />
                      Hard constraint
                    </label>
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="section-card">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Step 4</p>
                <h2>Validation review</h2>
              </div>
              <button
                className="button"
                disabled={busyStage === "validate"}
                onClick={handleValidate}
                type="button"
              >
                {busyStage === "validate" ? "Validating..." : "Run validation"}
              </button>
            </div>
            <p className="section-copy">
              Validation uses the exact survey payload that would be sent to the core on
              create.
            </p>
            {validationMessage ? (
              <div
                className={`callout ${
                  validationIssues.length === 0 ? "callout-success" : "callout-danger"
                }`}
              >
                <p>{validationMessage}</p>
              </div>
            ) : null}
            {validationIssues.length > 0 ? (
              <div className="issue-summary">
                <h3>Issues returned</h3>
                <ul className="issue-list">
                  {validationIssues.map((issue) => (
                    <li key={`${issue.path}-${issue.message}`}>
                      <strong>{issue.path}</strong>: {issue.message}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            {generalIssue ? <p className="general-issue">{generalIssue}</p> : null}
          </section>

          <section className="section-card">
            <div className="section-heading">
              <div>
                <p className="eyebrow">Step 5</p>
                <h2>Publish survey</h2>
              </div>
              <button
                className="button button-strong"
                disabled={busyStage === "create"}
                onClick={handleCreate}
                type="button"
              >
                {busyStage === "create" ? "Publishing..." : "Publish survey"}
              </button>
            </div>
            <p className="section-copy">
              Successful creation redirects into the report page, where survey details and
              report data poll continuously.
            </p>
          </section>
        </div>
      </section>

      <ApiTracePanel entries={traces} onClear={() => setTraces([])} title="Creator flow trace" />
    </main>
  );
}
