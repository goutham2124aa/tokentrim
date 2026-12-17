import { MODELS, QualityRequirement, TaskType } from "./models";
import { WorkloadLineInput } from "./costEngine";

const VALID_TASKS: TaskType[] = [
  "chat",
  "classification-extraction",
  "summarisation",
  "code-generation",
  "rag-qa",
  "agentic-multi-step",
];

const VALID_QUALITY: QualityRequirement[] = [
  "must-stay-frontier",
  "good-enough",
  "cheapest-that-works",
];

export interface ParsedIntakeResult {
  lines: WorkloadLineInput[];
  inferredFields: Record<string, string[]>;
}

export function validateAndNormalizeIntake(
  raw: unknown
): { ok: true; data: ParsedIntakeResult } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Intake output must be a JSON object." };
  }

  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.lines) || obj.lines.length === 0) {
    return { ok: false, error: "Intake output must contain at least one workload line." };
  }

  const inferredFields: Record<string, string[]> = {};
  const normalizedLines: WorkloadLineInput[] = [];

  for (let i = 0; i < obj.lines.length; i++) {
    const item = obj.lines[i];
    if (!item || typeof item !== "object") {
      return { ok: false, error: `Line ${i + 1} is not an object.` };
    }
    const row = item as Record<string, unknown>;

    const modelId =
      typeof row.modelId === "string" && MODELS.some((m) => m.id === row.modelId)
        ? row.modelId
        : null;
    if (!modelId) {
      return { ok: false, error: `Line ${i + 1} has an invalid or missing modelId.` };
    }

    const requestsPerMonth =
      typeof row.requestsPerMonth === "number" &&
      Number.isFinite(row.requestsPerMonth) &&
      row.requestsPerMonth >= 0
        ? row.requestsPerMonth
        : null;
    if (requestsPerMonth === null) {
      return { ok: false, error: `Line ${i + 1} has an invalid requestsPerMonth.` };
    }

    const avgInputTokens =
      typeof row.avgInputTokens === "number" &&
      Number.isFinite(row.avgInputTokens) &&
      row.avgInputTokens >= 0
        ? row.avgInputTokens
        : null;
    const avgOutputTokens =
      typeof row.avgOutputTokens === "number" &&
      Number.isFinite(row.avgOutputTokens) &&
      row.avgOutputTokens >= 0
        ? row.avgOutputTokens
        : null;
    if (avgInputTokens === null || avgOutputTokens === null) {
      return { ok: false, error: `Line ${i + 1} has invalid token counts.` };
    }

    const taskType =
      typeof row.taskType === "string" &&
      VALID_TASKS.includes(row.taskType as TaskType)
        ? (row.taskType as TaskType)
        : null;
    if (!taskType) {
      return { ok: false, error: `Line ${i + 1} has an invalid taskType.` };
    }

    const qualityRequirement =
      typeof row.qualityRequirement === "string" &&
      VALID_QUALITY.includes(row.qualityRequirement as QualityRequirement)
        ? (row.qualityRequirement as QualityRequirement)
        : null;
    if (!qualityRequirement) {
      return { ok: false, error: `Line ${i + 1} has an invalid qualityRequirement.` };
    }

    const repeatedPrefixShare =
      typeof row.repeatedPrefixShare === "number" &&
      row.repeatedPrefixShare >= 0 &&
      row.repeatedPrefixShare <= 1
        ? row.repeatedPrefixShare
        : 0;

    const batchableShare =
      typeof row.batchableShare === "number" &&
      row.batchableShare >= 0 &&
      row.batchableShare <= 1
        ? row.batchableShare
        : 0;

    const id =
      typeof row.id === "string" && row.id.trim().length > 0
        ? row.id.trim()
        : `line-${i + 1}`;

    inferredFields[id] = Array.isArray(row.inferredFields)
      ? row.inferredFields.filter((f): f is string => typeof f === "string")
      : [];

    normalizedLines.push({
      id,
      label: typeof row.label === "string" ? row.label : `Workload ${i + 1}`,
      modelId,
      requestsPerMonth,
      avgInputTokens,
      avgOutputTokens,
      taskType,
      qualityRequirement,
      repeatedPrefixShare,
      batchableShare,
    });
  }

  return {
    ok: true,
    data: {
      lines: normalizedLines,
      inferredFields,
    },
  };
}
