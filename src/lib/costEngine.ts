import {
  MODELS,
  ModelSpec,
  QualityRequirement,
  TaskType,
  getModelById,
} from "./models";

export interface WorkloadLineInput {
  id: string;
  label?: string;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  repeatedPrefixShare: number;
  batchableShare: number;
}

export interface ModelCandidateOption {
  model: ModelSpec;
  monthlyCost: number;
  meetsRequirement: boolean;
  tradeOff: string;
}

export interface LineCostResult {
  lineId: string;
  currentModel: ModelSpec;
  recommendedModel: ModelSpec;
  currentMonthlyCost: number;
  postDowngradeCost: number;
  downgradeSavings: number;
  cachingSavings: number;
  batchSavings: number;
  routingSavings: number;
  meterlineSavings: number;
  optimizedMonthlyCost: number;
  totalMonthlySavings: number;
  annualSavings: number;
  oneSentenceReason: string;
  topThreeOptions: ModelCandidateOption[];
}

export interface PortfolioCostResult {
  lines: LineCostResult[];
  currentMonthlySpend: number;
  optimizedMonthlySpend: number;
  totalMonthlySavings: number;
  totalAnnualSavings: number;
  leverTotals: {
    downgrade: number;
    caching: number;
    batch: number;
    routing: number;
    meterline: number;
  };
  calloutMode: "meterline-upsell" | "standard" | "low-savings-alert";
}

const ROUTING_ELIGIBLE_SHARE = 0.3;

function clamp01(val: number): number {
  if (Number.isNaN(val) || !Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(1, val));
}

function nonNeg(val: number): number {
  if (Number.isNaN(val) || !Number.isFinite(val)) return 0;
  return Math.max(0, val);
}

export function baseModelMonthlyCost(
  model: ModelSpec,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number
): number {
  const reqs = nonNeg(requestsPerMonth);
  const inTokensM = (reqs * nonNeg(avgInputTokens)) / 1_000_000;
  const outTokensM = (reqs * nonNeg(avgOutputTokens)) / 1_000_000;
  return inTokensM * model.inputPer1M + outTokensM * model.outputPer1M;
}

function meetsQuality(
  modelTier: QualityRequirement,
  required: QualityRequirement
): boolean {
  if (required === "must-stay-frontier") {
    return modelTier === "must-stay-frontier";
  }
  if (required === "good-enough") {
    return modelTier === "must-stay-frontier" || modelTier === "good-enough";
  }
  return true;
}

export function evaluateWorkloadLine(input: WorkloadLineInput): LineCostResult {
  const currentModel = getModelById(input.modelId);
  const reqs = nonNeg(input.requestsPerMonth);
  const avgIn = nonNeg(input.avgInputTokens);
  const avgOut = nonNeg(input.avgOutputTokens);
  const prefixShare = clamp01(input.repeatedPrefixShare);
  const batchShare = clamp01(input.batchableShare);

  const currentMonthlyCost = baseModelMonthlyCost(
    currentModel,
    reqs,
    avgIn,
    avgOut
  );

  const rankedCandidates: ModelCandidateOption[] = MODELS.map((candidate) => {
    const eligible = meetsQuality(
      candidate.tiersByTask[input.taskType],
      input.qualityRequirement
    );
    return {
      model: candidate,
      monthlyCost: baseModelMonthlyCost(candidate, reqs, avgIn, avgOut),
      meetsRequirement: eligible,
      tradeOff: candidate.tradeOffNote,
    };
  }).sort((a, b) => {
    if (a.meetsRequirement !== b.meetsRequirement) {
      return a.meetsRequirement ? -1 : 1;
    }
    return a.monthlyCost - b.monthlyCost;
  });

  const bestEligible = rankedCandidates.find((c) => c.meetsRequirement);
  const recommendedModel =
    bestEligible && bestEligible.monthlyCost <= currentMonthlyCost
      ? bestEligible.model
      : currentModel;

  const postDowngradeCost = Math.min(
    currentMonthlyCost,
    baseModelMonthlyCost(recommendedModel, reqs, avgIn, avgOut)
  );
  const downgradeSavings = Math.max(0, currentMonthlyCost - postDowngradeCost);

  let workingCost = postDowngradeCost;

  const totalInputMillions = (reqs * avgIn) / 1_000_000;
  const cachedInputMillions = totalInputMillions * prefixShare;
  const uncachedInputMillions = totalInputMillions - cachedInputMillions;
  const outputMillions = (reqs * avgOut) / 1_000_000;

  const costBeforeCaching = workingCost;
  const costAfterCaching =
    uncachedInputMillions * recommendedModel.inputPer1M +
    cachedInputMillions * recommendedModel.cachedInputPer1M +
    outputMillions * recommendedModel.outputPer1M;

  const cachingSavings =
    prefixShare > 0
      ? Math.max(0, Math.min(costBeforeCaching, costBeforeCaching - costAfterCaching))
      : 0;
  workingCost = Math.max(0, costBeforeCaching - cachingSavings);

  const batchSavings =
    batchShare > 0
      ? Math.max(0, workingCost * batchShare * recommendedModel.batchDiscountRatio)
      : 0;
  workingCost = Math.max(0, workingCost - batchSavings);

  const smallModel =
    MODELS.find(
      (m) => m.provider === recommendedModel.provider && m.size === "small"
    ) ?? MODELS.find((m) => m.id === "gpt-5-nano") ?? recommendedModel;

  const canRoute =
    input.qualityRequirement !== "must-stay-frontier" &&
    smallModel.id !== recommendedModel.id &&
    smallModel.inputPer1M < recommendedModel.inputPer1M;

  const nonBatchFraction = 1 - batchShare;
  const routedFraction = canRoute
    ? ROUTING_ELIGIBLE_SHARE * nonBatchFraction
    : 0;
  const unitRatio =
    recommendedModel.inputPer1M > 0
      ? Math.max(0, 1 - smallModel.inputPer1M / recommendedModel.inputPer1M)
      : 0;

  const routingSavings =
    routedFraction > 0
      ? Math.max(0, workingCost * routedFraction * unitRatio)
      : 0;
  workingCost = Math.max(0, workingCost - routingSavings);

  const meterlineSavings = Math.max(0, workingCost * 0.2);
  const optimizedMonthlyCost = Math.max(0, workingCost - meterlineSavings);

  const totalMonthlySavings = Math.max(
    0,
    currentMonthlyCost - optimizedMonthlyCost
  );
  const annualSavings = totalMonthlySavings * 12;

  const oneSentenceReason =
    recommendedModel.id !== currentModel.id
      ? `Switching from ${currentModel.name} to ${recommendedModel.name} satisfies ${input.qualityRequirement.replace(/-/g, " ")} for ${input.taskType} at lower token rates before applying caching, batching, routing, and Meterline discounts.`
      : `Keeping ${currentModel.name} preserves required quality while capturing savings through caching, batching, routing, and Meterline committed capacity.`;

  return {
    lineId: input.id,
    currentModel,
    recommendedModel,
    currentMonthlyCost,
    postDowngradeCost,
    downgradeSavings,
    cachingSavings,
    batchSavings,
    routingSavings,
    meterlineSavings,
    optimizedMonthlyCost,
    totalMonthlySavings,
    annualSavings,
    oneSentenceReason,
    topThreeOptions: rankedCandidates.slice(0, 3),
  };
}

export function evaluatePortfolio(lines: WorkloadLineInput[]): PortfolioCostResult {
  const evaluatedLines = lines.map(evaluateWorkloadLine);

  const currentMonthlySpend = evaluatedLines.reduce(
    (sum, l) => sum + l.currentMonthlyCost,
    0
  );
  const optimizedMonthlySpend = evaluatedLines.reduce(
    (sum, l) => sum + l.optimizedMonthlyCost,
    0
  );
  const totalMonthlySavings = Math.max(
    0,
    currentMonthlySpend - optimizedMonthlySpend
  );
  const totalAnnualSavings = totalMonthlySavings * 12;

  const leverTotals = evaluatedLines.reduce(
    (acc, l) => {
      acc.downgrade += l.downgradeSavings;
      acc.caching += l.cachingSavings;
      acc.batch += l.batchSavings;
      acc.routing += l.routingSavings;
      acc.meterline += l.meterlineSavings;
      return acc;
    },
    { downgrade: 0, caching: 0, batch: 0, routing: 0, meterline: 0 }
  );

  let calloutMode: PortfolioCostResult["calloutMode"] = "standard";
  if (totalMonthlySavings > 1000) {
    calloutMode = "meterline-upsell";
  } else if (totalMonthlySavings < 50) {
    calloutMode = "low-savings-alert";
  }

  return {
    lines: evaluatedLines,
    currentMonthlySpend,
    optimizedMonthlySpend,
    totalMonthlySavings,
    totalAnnualSavings,
    leverTotals,
    calloutMode,
  };
}
