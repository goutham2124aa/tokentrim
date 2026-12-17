import { describe, expect, it } from "vitest";
import { evaluatePortfolio, evaluateWorkloadLine } from "./costEngine";
import { validateAndNormalizeIntake } from "./intakeSchema";

describe("TokenTrim Deterministic Cost Engine", () => {
  it("calculates baseline monthly cost accurately from published per-token prices", () => {
    const res = evaluateWorkloadLine({
      id: "l1",
      modelId: "gpt-5-4",
      requestsPerMonth: 1_000_000,
      avgInputTokens: 1000,
      avgOutputTokens: 500,
      taskType: "chat",
      qualityRequirement: "must-stay-frontier",
      repeatedPrefixShare: 0,
      batchableShare: 0,
    });

    expect(res.currentMonthlyCost).toBeCloseTo(10_000, 6);
  });

  it("recommends a cheaper model when quality requirement permits downgrade", () => {
    const res = evaluateWorkloadLine({
      id: "l2",
      modelId: "claude-opus-5-5",
      requestsPerMonth: 200_000,
      avgInputTokens: 2000,
      avgOutputTokens: 500,
      taskType: "classification-extraction",
      qualityRequirement: "cheapest-that-works",
      repeatedPrefixShare: 0,
      batchableShare: 0,
    });

    expect(res.recommendedModel.id).not.toBe("claude-opus-5-5");
    expect(res.postDowngradeCost).toBeLessThan(res.currentMonthlyCost);
    expect(res.downgradeSavings).toBeGreaterThan(0);
  });

  it("never double-counts savings across sequential levers or replaced models", () => {
    const res = evaluateWorkloadLine({
      id: "l3",
      modelId: "gpt-5-4",
      requestsPerMonth: 500_000,
      avgInputTokens: 2000,
      avgOutputTokens: 500,
      taskType: "summarisation",
      qualityRequirement: "good-enough",
      repeatedPrefixShare: 0.6,
      batchableShare: 0.5,
    });

    const sumOfLevers =
      res.downgradeSavings +
      res.cachingSavings +
      res.batchSavings +
      res.routingSavings +
      res.meterlineSavings;

    expect(sumOfLevers).toBeCloseTo(res.totalMonthlySavings, 6);
    expect(res.optimizedMonthlyCost).toBeCloseTo(
      res.currentMonthlyCost - res.totalMonthlySavings,
      6
    );
    expect(res.optimizedMonthlyCost).toBeGreaterThanOrEqual(0);
  });

  it("applies Meterline 20% committed discount last on remaining spend", () => {
    const res = evaluateWorkloadLine({
      id: "l4",
      modelId: "gpt-5-4",
      requestsPerMonth: 100_000,
      avgInputTokens: 1000,
      avgOutputTokens: 200,
      taskType: "chat",
      qualityRequirement: "must-stay-frontier",
      repeatedPrefixShare: 0,
      batchableShare: 0,
    });

    expect(res.meterlineSavings).toBeCloseTo(res.currentMonthlyCost * 0.2, 6);
    expect(res.optimizedMonthlyCost).toBeCloseTo(res.currentMonthlyCost * 0.8, 6);
  });

  it("triggers low-savings alert when monthly savings are under $50", () => {
    const portfolio = evaluatePortfolio([
      {
        id: "tiny",
        modelId: "llama-3-1-8b-instant",
        requestsPerMonth: 1000,
        avgInputTokens: 300,
        avgOutputTokens: 100,
        taskType: "chat",
        qualityRequirement: "cheapest-that-works",
        repeatedPrefixShare: 0,
        batchableShare: 0,
      },
    ]);

    expect(portfolio.totalMonthlySavings).toBeLessThan(50);
    expect(portfolio.calloutMode).toBe("low-savings-alert");
  });

  it("triggers Meterline upsell when monthly savings exceed $1,000", () => {
    const portfolio = evaluatePortfolio([
      {
        id: "large",
        modelId: "claude-opus-5-5",
        requestsPerMonth: 2_000_000,
        avgInputTokens: 2500,
        avgOutputTokens: 800,
        taskType: "chat",
        qualityRequirement: "good-enough",
        repeatedPrefixShare: 0.5,
        batchableShare: 0.4,
      },
    ]);

    expect(portfolio.totalMonthlySavings).toBeGreaterThan(1000);
    expect(portfolio.calloutMode).toBe("meterline-upsell");
  });
});

describe("LLM Intake Output Validation", () => {
  it("accepts valid structured LLM intake output and preserves inferred fields", () => {
    const valid = validateAndNormalizeIntake({
      lines: [
        {
          id: "support-bot",
          label: "Support Bot",
          modelId: "gpt-5-4",
          requestsPerMonth: 40000,
          avgInputTokens: 1800,
          avgOutputTokens: 350,
          taskType: "chat",
          qualityRequirement: "good-enough",
          repeatedPrefixShare: 0.7,
          batchableShare: 0,
          inferredFields: ["avgInputTokens", "avgOutputTokens", "repeatedPrefixShare"],
        },
      ],
    });

    expect(valid.ok).toBe(true);
    if (valid.ok) {
      expect(valid.data.lines).toHaveLength(1);
      expect(valid.data.inferredFields["support-bot"]).toContain("avgInputTokens");
    }
  });

  it("rejects malformed LLM intake output with an explicit error", () => {
    const invalid = validateAndNormalizeIntake({
      lines: [
        {
          id: "bad-line",
          modelId: "nonexistent-model-xyz",
          requestsPerMonth: -50,
        },
      ],
    });

    expect(invalid.ok).toBe(false);
  });
});
