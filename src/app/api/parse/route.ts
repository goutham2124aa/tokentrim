import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { MODELS } from "@/lib/models";

const MAX_INPUT_LENGTH = 1500;
const RATE_LIMIT_WINDOW_MS = 60_000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 10;
const DAILY_SPEND_CAP_USD = 5.0;
const ESTIMATED_COST_PER_PARSE_USD = 0.002; // conservative estimate per call

// In-memory store (replace with Redis/Upstash in production for multi-instance)
const ipHits = new Map<string, { count: number; resetAt: number }>();
let dailySpend = { date: new Date().toISOString().slice(0, 10), usd: 0 };

const WorkloadLineSchema = z.object({
  id: z.string(),
  label: z.string().min(1).max(80),
  modelId: z.string(),
  requestsPerMonth: z.number().int().min(1).max(1_000_000_000),
  avgInputTokens: z.number().int().min(1).max(200_000),
  avgOutputTokens: z.number().int().min(1).max(100_000),
  taskType: z.enum([
    "chat",
    "classification",
    "summarisation",
    "code",
    "rag",
    "agentic",
  ]),
  qualityReq: z.enum(["frontier", "good_enough", "cheapest"]),
  repeatedPrefixPct: z.number().min(0).max(100),
  batchableSharePct: z.number().min(0).max(100),
  inferredFields: z.array(z.string()).default([]),
});

const ParseResponseSchema = z.object({
  lines: z.array(WorkloadLineSchema).min(1).max(10),
});

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = ipHits.get(ip);
  if (!entry || now > entry.resetAt) {
    ipHits.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= MAX_REQUESTS_PER_WINDOW) return false;
  entry.count += 1;
  return true;
}

function checkDailyBudget(): boolean {
  const today = new Date().toISOString().slice(0, 10);
  if (dailySpend.date !== today) {
    dailySpend = { date: today, usd: 0 };
  }
  return dailySpend.usd + ESTIMATED_COST_PER_PARSE_USD <= DAILY_SPEND_CAP_USD;
}

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";

    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { fallback: true, error: "Rate limit reached. Please try again in a minute or use the manual form." },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => null);
    const description = typeof body?.description === "string" ? body.description.trim() : "";

    if (!description || description.length > MAX_INPUT_LENGTH) {
      return NextResponse.json(
        {
          fallback: true,
          error: `Description must be between 1 and ${MAX_INPUT_LENGTH} characters.`,
        },
        { status: 400 }
      );
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey || !checkDailyBudget()) {
      return NextResponse.json(
        {
          fallback: true,
          error: "AI intake is currently unavailable (daily cap reached or disabled). Use the manual form below.",
        },
        { status: 503 }
      );
    }

    const allowedModelIds = MODELS.map((m) => m.id).join(", ");
    const systemPrompt = `You extract structured LLM API workload lines from plain English.
Return ONLY valid JSON matching: { "lines": [ { "id": string, "label": string, "modelId": one of [${allowedModelIds}], "requestsPerMonth": number, "avgInputTokens": number, "avgOutputTokens": number, "taskType": "chat"|"classification"|"summarisation"|"code"|"rag"|"agentic", "qualityReq": "frontier"|"good_enough"|"cheapest", "repeatedPrefixPct": 0-100, "batchableSharePct": 0-100, "inferredFields": string[] } ] }.
If a value is not explicitly stated, infer a sensible default and include that field name in "inferredFields".`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        response_format: { type: "json_object" },
        temperature: 0,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: description },
        ],
      }),
      signal: controller.signal,
    }).finally(() => clearTimeout(timeout));

    dailySpend.usd += ESTIMATED_COST_PER_PARSE_USD;

    if (!response.ok) {
      return NextResponse.json(
        { fallback: true, error: "AI parsing failed. Please use the manual form below." },
        { status: 502 }
      );
    }

    const data = await response.json();
    const rawContent = data?.choices?.[0]?.message?.content;
    const parsedJson = JSON.parse(rawContent);
    const validated = ParseResponseSchema.safeParse(parsedJson);

    if (!validated.success) {
      return NextResponse.json(
        { fallback: true, error: "AI returned unexpected data. Please fill out the manual form." },
        { status: 422 }
      );
    }

    // Ensure every modelId exists in our catalog
    const validIds = new Set(MODELS.map((m) => m.id));
    const lines = validated.data.lines.map((line) => ({
      ...line,
      modelId: validIds.has(line.modelId) ? line.modelId : MODELS[0].id,
    }));

    return NextResponse.json({ fallback: false, lines });
  } catch {
    return NextResponse.json(
      { fallback: true, error: "AI parsing timed out or errored. Please use the manual form below." },
      { status: 500 }
    );
  }
}