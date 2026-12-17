import { NextRequest, NextResponse } from "next/server";
import { validateAndNormalizeIntake } from "@/lib/intakeSchema";
import { MODELS } from "@/lib/models";

const MAX_INPUT_CHARS = 2000;

export const SYSTEM_INTAKE_PROMPT = `You convert plain-English descriptions of LLM API workloads into structured workload lines for TokenTrim.
Return ONLY valid JSON matching this shape:
{
  "lines": [
    {
      "id": "string",
      "label": "string",
      "modelId": one of ${JSON.stringify(MODELS.map((m) => m.id))},
      "requestsPerMonth": number,
      "avgInputTokens": number,
      "avgOutputTokens": number,
      "taskType": "chat" | "classification-extraction" | "summarisation" | "code-generation" | "rag-qa" | "agentic-multi-step",
      "qualityRequirement": "must-stay-frontier" | "good-enough" | "cheapest-that-works",
      "repeatedPrefixShare": number between 0 and 1,
      "batchableShare": number between 0 and 1,
      "inferredFields": ["string"]
    }
  ]
}
Any field not explicitly stated in the user's text must be reasonably estimated and listed in "inferredFields".`;

function heuristicFallbackLines(text: string) {
  const lower = text.toLowerCase();
  const lines = [];

  if (lower.includes("chat") || lower.includes("support") || lines.length === 0) {
    lines.push({
      id: "line-chat",
      label: "Primary Chat / Assistant",
      modelId: lower.includes("claude") ? "claude-sonnet-5-5" : "gpt-5-4",
      requestsPerMonth: 40000,
      avgInputTokens: 1600,
      avgOutputTokens: 350,
      taskType: "chat" as const,
      qualityRequirement: "good-enough" as const,
      repeatedPrefixShare: lower.includes("system prompt") ? 0.65 : 0.2,
      batchableShare: 0,
      inferredFields: [
        "modelId",
        "requestsPerMonth",
        "avgInputTokens",
        "avgOutputTokens",
        "qualityRequirement",
        "repeatedPrefixShare",
        "batchableShare",
      ],
    });
  }

  if (lower.includes("nightly") || lower.includes("tag") || lower.includes("classif") || lower.includes("batch")) {
    lines.push({
      id: "line-batch-job",
      label: "Batch / Classification Job",
      modelId: "gpt-5",
      requestsPerMonth: 200000,
      avgInputTokens: 900,
      avgOutputTokens: 120,
      taskType: "classification-extraction" as const,
      qualityRequirement: "cheapest-that-works" as const,
      repeatedPrefixShare: 0.3,
      batchableShare: 0.9,
      inferredFields: [
        "modelId",
        "requestsPerMonth",
        "avgInputTokens",
        "avgOutputTokens",
        "qualityRequirement",
        "repeatedPrefixShare",
        "batchableShare",
      ],
    });
  }

  return lines;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const promptText = typeof body?.description === "string" ? body.description.trim() : "";

    if (!promptText) {
      return NextResponse.json(
        { ok: false, error: "Please enter a plain-English workload description." },
        { status: 400 }
      );
    }

    if (promptText.length > MAX_INPUT_CHARS) {
      return NextResponse.json(
        { ok: false, error: `Description exceeds maximum length of ${MAX_INPUT_CHARS} characters.` },
        { status: 400 }
      );
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      const fallback = validateAndNormalizeIntake({ lines: heuristicFallbackLines(promptText) });
      return NextResponse.json({
        ok: true,
        source: "fallback-heuristic",
        warning: "Live LLM key not configured; used rule-based draft—please review and edit fields before calculating.",
        data: fallback.ok ? fallback.data : { lines: [], inferredFields: {} },
      });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);

    try {
      const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "gpt-4o-mini",
          temperature: 0,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: SYSTEM_INTAKE_PROMPT },
            { role: "user", content: promptText },
          ],
        }),
      });

      if (!response.ok) {
        throw new Error(`Upstream LLM status ${response.status}`);
      }

      const completion = await response.json();
      const rawContent = completion?.choices?.[0]?.message?.content;
      const parsedJson = typeof rawContent === "string" ? JSON.parse(rawContent) : null;
      const validated = validateAndNormalizeIntake(parsedJson);

      if (!validated.ok) {
        throw new Error(validated.error);
      }

      return NextResponse.json({
        ok: true,
        source: "llm",
        data: validated.data,
      });
    } finally {
      clearTimeout(timer);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Intake parsing failed.";
    return NextResponse.json(
      {
        ok: false,
        fallbackToManual: true,
        error: `Plain-English intake could not complete (${message}). Use the manual workload form below.`,
      },
      { status: 200 }
    );
  }
}
