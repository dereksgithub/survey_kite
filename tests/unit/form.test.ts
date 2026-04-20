import { describe, expect, it } from "vitest";

import { normalizeCoreError } from "@/lib/core/errors";
import {
  buildQuestionConfig,
  buildSurveyCreatePayload,
  initialCreatorSurveyFormState,
  multiplyMoney,
  normalizeDecimalInput,
  toUtcIsoString,
} from "@/lib/app/form";

describe("form helpers", () => {
  it("normalizes decimal inputs to string-backed money", () => {
    expect(normalizeDecimalInput("1.5")).toBe("1.50");
    expect(multiplyMoney("1.50", "50")).toBe("75.00");
  });

  it("serializes browser-local datetime values to UTC ISO strings", () => {
    expect(toUtcIsoString("2026-04-20T23:59")).toMatch(/Z$/);
  });

  it("rejects invalid choice configuration", () => {
    expect(() =>
      buildQuestionConfig({
        prompt: "Broken question",
        questionType: "multiple_choice",
        required: true,
        isAttentionCheck: false,
        optionsText: "only_one",
        matrixRowsText: "",
        matrixColumnsText: "",
      }),
    ).toThrow(/at least two options/i);
  });

  it("builds a survey payload with UTC deadline and decimal strings", () => {
    const payload = buildSurveyCreatePayload(initialCreatorSurveyFormState);

    expect(payload.price_per_response).toBe("1.50");
    expect(payload.total_budget).toBe("75.00");
    expect(payload.deadline).toMatch(/Z$/);
    expect(payload.questions).toHaveLength(1);
  });

  it("normalizes field-level core errors", () => {
    const normalized = normalizeCoreError(400, {
      detail: [
        {
          loc: ["body", "total_budget"],
          msg: "must be >= price_per_response * target_response_count",
          type: "value_error",
        },
      ],
    });

    expect(normalized.issues).toEqual([
      {
        path: "total_budget",
        message: "must be >= price_per_response * target_response_count",
        type: "value_error",
      },
    ]);
  });
});
