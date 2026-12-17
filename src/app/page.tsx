"use client";

import { useMemo, useState } from "react";

interface ModelPricing {
  id: string;
  name: string;
  provider: string;
  inputPer1M: number;
  outputPer1M: number;
  tier: "flagship" | "mid" | "small";
}

interface WorkloadPreset {
  id: string;
  label: string;
  modelId: string;
  requests: number;
  inputTokens: number;
  outputTokens: number;
  useCaching: boolean;
  useRouting: boolean;
  useBatching: boolean;
  useMeterline: boolean;
  outputTrimPct: number;
}

const MODELS: ModelPricing[] = [
  // OpenAI (2026 lineup + legacy reference)
  { id: "gpt-6-astra", name: "GPT-6 Astra", provider: "OpenAI", inputPer1M: 10.0, outputPer1M: 50.0, tier: "flagship" },
  { id: "gpt-6.1-sol", name: "GPT-6.1 Sol", provider: "OpenAI", inputPer1M: 2.0, outputPer1M: 10.0, tier: "mid" },
  { id: "gpt-6.1-terra", name: "GPT-6.1 Terra", provider: "OpenAI", inputPer1M: 1.0, outputPer1M: 5.0, tier: "mid" },
  { id: "gpt-6-luna", name: "GPT-6 Luna", provider: "OpenAI", inputPer1M: 0.1, outputPer1M: 0.5, tier: "small" },
  { id: "gpt-4o", name: "GPT-4o (legacy)", provider: "OpenAI", inputPer1M: 2.5, outputPer1M: 10.0, tier: "flagship" },
  { id: "gpt-4o-mini", name: "GPT-4o mini", provider: "OpenAI", inputPer1M: 0.15, outputPer1M: 0.6, tier: "small" },
  // Anthropic (2026 lineup)
  { id: "claude-fable-5.2", name: "Claude Fable 5.2", provider: "Anthropic", inputPer1M: 8.0, outputPer1M: 40.0, tier: "flagship" },
  { id: "claude-opus-5.5", name: "Claude Opus 5.5", provider: "Anthropic", inputPer1M: 4.0, outputPer1M: 20.0, tier: "flagship" },
  { id: "claude-sonnet-5.5", name: "Claude Sonnet 5.5", provider: "Anthropic", inputPer1M: 2.0, outputPer1M: 10.0, tier: "mid" },
  { id: "claude-haiku-5.5", name: "Claude Haiku 5.5", provider: "Anthropic", inputPer1M: 0.1, outputPer1M: 0.5, tier: "small" },
  // Google (2026 preview tiers)
  { id: "gemini-3.1-pro", name: "Gemini 3.1 Pro", provider: "Google", inputPer1M: 2.0, outputPer1M: 12.0, tier: "mid" },
  { id: "gemini-3.1-flash-lite", name: "Gemini 3.1 Flash-Lite", provider: "Google", inputPer1M: 0.25, outputPer1M: 1.5, tier: "small" },
];

const PRESETS: WorkloadPreset[] = [
  {
    id: "support",
    label: "Support Bot",
    modelId: "gpt-6.1-sol",
    requests: 100000,
    inputTokens: 1500,
    outputTokens: 400,
    useCaching: true,
    useRouting: true,
    useBatching: false,
    useMeterline: true,
    outputTrimPct: 20,
  },
  {
    id: "rag",
    label: "RAG / Doc Q&A",
    modelId: "claude-sonnet-5.5",
    requests: 50000,
    inputTokens: 4000,
    outputTokens: 500,
    useCaching: true,
    useRouting: true,
    useBatching: false,
    useMeterline: true,
    outputTrimPct: 15,
  },
  {
    id: "coding",
    label: "Code Assistant",
    modelId: "claude-opus-5.5",
    requests: 30000,
    inputTokens: 3000,
    outputTokens: 900,
    useCaching: true,
    useRouting: false,
    useBatching: false,
    useMeterline: true,
    outputTrimPct: 10,
  },
  {
    id: "batch",
    label: "Batch Pipeline",
    modelId: "gemini-3.1-pro",
    requests: 200000,
    inputTokens: 2000,
    outputTokens: 300,
    useCaching: true,
    useRouting: false,
    useBatching: true,
    useMeterline: true,
    outputTrimPct: 25,
  },
];

const USD_TO_INR = 84;

export default function HomePage() {
  const [activePreset, setActivePreset] = useState<string>("support");
  const [currency, setCurrency] = useState<"USD" | "INR">("USD");
  const [modelId, setModelId] = useState<string>("gpt-6.1-sol");
  const [requestsPerMonth, setRequestsPerMonth] = useState<number>(100000);
  const [avgInputTokens, setAvgInputTokens] = useState<number>(1500);
  const [avgOutputTokens, setAvgOutputTokens] = useState<number>(400);

  const [useCaching, setUseCaching] = useState<boolean>(true);
  const [useBatching, setUseBatching] = useState<boolean>(false);
  const [useRouting, setUseRouting] = useState<boolean>(true);
  const [useMeterline, setUseMeterline] = useState<boolean>(true);
  const [outputTrimPct, setOutputTrimPct] = useState<number>(20);
  const [planFee, setPlanFee] = useState<number>(50);
  const [copied, setCopied] = useState<boolean>(false);

  const applyPreset = (preset: WorkloadPreset) => {
    setActivePreset(preset.id);
    setModelId(preset.modelId);
    setRequestsPerMonth(preset.requests);
    setAvgInputTokens(preset.inputTokens);
    setAvgOutputTokens(preset.outputTokens);
    setUseCaching(preset.useCaching);
    setUseRouting(preset.useRouting);
    setUseBatching(preset.useBatching);
    setUseMeterline(preset.useMeterline);
    setOutputTrimPct(preset.outputTrimPct);
  };

  const breakdown = useMemo(() => {
    const model = MODELS.find((m) => m.id === modelId) ?? MODELS[0];
    const totalInputM = (requestsPerMonth * avgInputTokens) / 1_000_000;
    const totalOutputM = (requestsPerMonth * avgOutputTokens) / 1_000_000;

    const baselineInput = totalInputM * model.inputPer1M;
    const baselineOutput = totalOutputM * model.outputPer1M;
    const baselineTotal = baselineInput + baselineOutput;

    let runningCost = baselineTotal;

    // 1. Prompt caching (saves ~40% on input tokens if enabled)
    const cachingSaving = useCaching ? baselineInput * 0.4 : 0;
    runningCost -= cachingSaving;

    // 2. Output token reduction (shorter responses / lower reasoning overhead)
    const outputTrimSaving = baselineOutput * (outputTrimPct / 100);
    runningCost -= outputTrimSaving;

    // 3. Traffic routing to smaller model for simple queries (saves ~35% of remaining)
    const routingSaving = useRouting && model.tier !== "small" ? runningCost * 0.35 : 0;
    runningCost -= routingSaving;

    // 4. Batch API discount (saves ~25% of remaining non-urgent traffic)
    const batchingSaving = useBatching ? runningCost * 0.25 : 0;
    runningCost -= batchingSaving;

    const preMeterlineCost = runningCost;

    // 5. Meterline 20% committed-capacity discount (applied last to avoid double-counting)
    const meterlineSaving = useMeterline ? preMeterlineCost * 0.2 : 0;
    runningCost -= meterlineSaving;

    const totalSavings = baselineTotal - runningCost;
    const savingsPct = baselineTotal > 0 ? (totalSavings / baselineTotal) * 100 : 0;
    const remainingPct = baselineTotal > 0 ? (runningCost / baselineTotal) * 100 : 0;

    // Break-even check for a fixed monthly plan fee (stored in USD) at 20% Meterline discount
    const breakEvenSpend = planFee > 0 ? planFee / 0.2 : 0;
    const netPlanBenefit = useMeterline ? meterlineSaving - planFee : -planFee;
    const planPaysOff = useMeterline && meterlineSaving >= planFee;

    return {
      model,
      baselineTotal,
      cachingSaving,
      outputTrimSaving,
      routingSaving,
      batchingSaving,
      preMeterlineCost,
      meterlineSaving,
      finalTotal: runningCost,
      totalSavings,
      savingsPct,
      remainingPct,
      breakEvenSpend,
      netPlanBenefit,
      planPaysOff,
    };
  }, [
    modelId,
    requestsPerMonth,
    avgInputTokens,
    avgOutputTokens,
    useCaching,
    useBatching,
    useRouting,
    useMeterline,
    outputTrimPct,
    planFee,
  ]);

  const fmt = (usdAmount: number) => {
    const value = currency === "INR" ? usdAmount * USD_TO_INR : usdAmount;
    return value.toLocaleString(currency === "INR" ? "en-IN" : "en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: currency === "INR" ? 0 : 2,
    });
  };

  const handleCopyReport = async () => {
    const planStatus = useMeterline
      ? breakdown.planPaysOff
        ? `Worth it (+${fmt(breakdown.netPlanBenefit)}/mo net)`
        : `Below break-even (-${fmt(Math.abs(breakdown.netPlanBenefit))}/mo net)`
      : "Meterline disabled";

    const report = [
      `TokenTrim · LLM Cost Optimization Report (${currency})`,
      `Model: ${breakdown.model.provider} — ${breakdown.model.name}`,
      `Volume: ${requestsPerMonth.toLocaleString()} req/mo (${avgInputTokens} in / ${avgOutputTokens} out tokens)`,
      `Output Trim: ${outputTrimPct}%`,
      `Current Spend: ${fmt(breakdown.baselineTotal)}/mo`,
      `Optimized Spend: ${fmt(breakdown.finalTotal)}/mo`,
      `Total Savings: ${fmt(breakdown.totalSavings)}/mo (${breakdown.savingsPct.toFixed(1)}%)`,
      `Plan Check (${fmt(planFee)}/mo fee): ${planStatus}`,
    ].join("\n");

    try {
      await navigator.clipboard.writeText(report);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API requires HTTPS / user gesture
    }
  };

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 py-10 px-4">
      <div className="max-w-4xl mx-auto space-y-8">
        <header className="text-center space-y-3">
          <div className="flex items-center justify-center gap-2">
            <span className="inline-block rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
              Meterline · TokenTrim
            </span>
            <div className="inline-flex rounded-full border border-slate-200 bg-white p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => setCurrency("USD")}
                className={`rounded-full px-2.5 py-0.5 transition ${
                  currency === "USD" ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                USD ($)
              </button>
              <button
                type="button"
                onClick={() => setCurrency("INR")}
                className={`rounded-full px-2.5 py-0.5 transition ${
                  currency === "INR" ? "bg-slate-900 text-white" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                INR (₹)
              </button>
            </div>
          </div>
          <h1 className="text-3xl font-bold tracking-tight">LLM Cost Optimizer</h1>
          <p className="text-slate-600">
            Estimate your monthly API spend and see non-double-counted savings across optimization levers.
          </p>
        </header>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Workload Form */}
          <section className="rounded-xl bg-white p-6 shadow-sm border border-slate-200 space-y-5">
            <div className="space-y-2">
              <h2 className="text-lg font-semibold">Workload Details</h2>
              <div className="flex flex-wrap gap-2">
                {PRESETS.map((preset) => {
                  const isActive = activePreset === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => applyPreset(preset)}
                      className={`rounded-full px-3 py-1 text-xs font-medium transition border ${
                        isActive
                          ? "bg-indigo-600 text-white border-indigo-600"
                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700" htmlFor="model">
                Current Model
              </label>
              <select
                id="model"
                value={modelId}
                onChange={(e) => {
                  setActivePreset("");
                  setModelId(e.target.value);
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {MODELS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.provider} — {m.name} (${m.inputPer1M} / ${m.outputPer1M} per 1M)
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700" htmlFor="requests">
                Monthly Requests
              </label>
              <input
                id="requests"
                type="number"
                min={0}
                value={requestsPerMonth}
                onChange={(e) => {
                  setActivePreset("");
                  setRequestsPerMonth(Math.max(0, Number(e.target.value)));
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700" htmlFor="inputTokens">
                  Avg Input Tokens
                </label>
                <input
                  id="inputTokens"
                  type="number"
                  min={0}
                  value={avgInputTokens}
                  onChange={(e) => {
                    setActivePreset("");
                    setAvgInputTokens(Math.max(0, Number(e.target.value)));
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-sm font-medium text-slate-700" htmlFor="outputTokens">
                  Avg Output Tokens
                </label>
                <input
                  id="outputTokens"
                  type="number"
                  min={0}
                  value={avgOutputTokens}
                  onChange={(e) => {
                    setActivePreset("");
                    setAvgOutputTokens(Math.max(0, Number(e.target.value)));
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-2 space-y-2 border-t border-slate-100">
              <p className="text-sm font-medium text-slate-700">Optimization Levers</p>
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useCaching}
                  onChange={(e) => {
                    setActivePreset("");
                    setUseCaching(e.target.checked);
                  }}
                />
                Prompt caching (~40% input savings)
              </label>

              <div className="space-y-1 py-1">
                <div className="flex justify-between text-xs text-slate-600">
                  <label htmlFor="outputTrim">Output token trimming (concise responses)</label>
                  <span className="font-semibold text-slate-900">{outputTrimPct}%</span>
                </div>
                <input
                  id="outputTrim"
                  type="range"
                  min={0}
                  max={60}
                  step={5}
                  value={outputTrimPct}
                  onChange={(e) => {
                    setActivePreset("");
                    setOutputTrimPct(Number(e.target.value));
                  }}
                  className="w-full accent-indigo-600"
                />
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useRouting}
                  onChange={(e) => {
                    setActivePreset("");
                    setUseRouting(e.target.checked);
                  }}
                />
                Smart traffic routing (35% off remaining)
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useBatching}
                  onChange={(e) => {
                    setActivePreset("");
                    setUseBatching(e.target.checked);
                  }}
                />
                Batch API for async jobs (25% off remaining)
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={useMeterline}
                  onChange={(e) => {
                    setActivePreset("");
                    setUseMeterline(e.target.checked);
                  }}
                />
                Meterline committed capacity (20% off remaining)
              </label>
            </div>

            <div className="pt-2 space-y-1 border-t border-slate-100">
              <label className="text-sm font-medium text-slate-700" htmlFor="planFee">
                Monthly Committed Plan Fee (USD)
              </label>
              <input
                id="planFee"
                type="number"
                min={0}
                value={planFee}
                onChange={(e) => setPlanFee(Math.max(0, Number(e.target.value)))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </section>

          {/* Results Summary */}
          <section className="rounded-xl bg-white p-6 shadow-sm border border-slate-200 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-semibold">Monthly Cost Breakdown</h2>
                <button
                  type="button"
                  onClick={handleCopyReport}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                >
                  {copied ? "Copied!" : "Copy Report"}
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-lg bg-slate-50 p-4 border border-slate-200">
                  <p className="text-xs font-medium text-slate-500 uppercase">Current Spend</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">{fmt(breakdown.baselineTotal)}</p>
                </div>
                <div className="rounded-lg bg-emerald-50 p-4 border border-emerald-200">
                  <p className="text-xs font-medium text-emerald-700 uppercase">Optimized Spend</p>
                  <p className="mt-1 text-2xl font-bold text-emerald-700">{fmt(breakdown.finalTotal)}</p>
                </div>
              </div>

              {/* Visual Spend Comparison Bar */}
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-500">
                  <span>Remaining ({breakdown.remainingPct.toFixed(1)}%)</span>
                  <span>Saved ({breakdown.savingsPct.toFixed(1)}%)</span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-emerald-100 flex">
                  <div
                    className="h-full bg-emerald-600 transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.max(0, breakdown.remainingPct))}%` }}
                  />
                </div>
              </div>

              <div className="space-y-2 text-sm pt-2">
                <div className="flex justify-between text-slate-600">
                  <span>Prompt caching</span>
                  <span className="font-medium text-emerald-700">-{fmt(breakdown.cachingSaving)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Output trimming ({outputTrimPct}%)</span>
                  <span className="font-medium text-emerald-700">-{fmt(breakdown.outputTrimSaving)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Traffic routing</span>
                  <span className="font-medium text-emerald-700">-{fmt(breakdown.routingSaving)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Batching</span>
                  <span className="font-medium text-emerald-700">-{fmt(breakdown.batchingSaving)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Meterline (20% committed)</span>
                  <span className="font-medium text-emerald-700">-{fmt(breakdown.meterlineSaving)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2 font-semibold text-slate-900">
                  <span>Total Savings ({breakdown.savingsPct.toFixed(1)}%)</span>
                  <span className="text-emerald-700">-{fmt(breakdown.totalSavings)}/mo</span>
                </div>
              </div>

              {/* Plan Break-Even Check */}
              <div
                className={`rounded-lg p-4 border text-sm space-y-1 ${
                  breakdown.planPaysOff
                    ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                    : "bg-amber-50 border-amber-200 text-amber-900"
                }`}
              >
                <p className="font-semibold">
                  Plan Break-Even Check:{" "}
                  {useMeterline
                    ? breakdown.planPaysOff
                      ? "Worth it"
                      : "Below break-even"
                    : "Meterline disabled"}
                </p>
                <p className="text-xs leading-relaxed">
                  {useMeterline ? (
                    <>
                      At a {fmt(planFee)}/mo plan fee, you need at least{" "}
                      <strong>{fmt(breakdown.breakEvenSpend)}/mo</strong> in pre-plan spend to break even. Your
                      current pre-plan spend is <strong>{fmt(breakdown.preMeterlineCost)}/mo</strong>, giving a net{" "}
                      <strong>
                        {breakdown.netPlanBenefit >= 0
                          ? `${fmt(breakdown.netPlanBenefit)}/mo gain`
                          : `${fmt(Math.abs(breakdown.netPlanBenefit))}/mo loss`}
                      </strong>
                      .
                    </>
                  ) : (
                    <>Enable Meterline committed capacity to evaluate if the {fmt(planFee)}/mo plan fee pays off.</>
                  )}
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-500">
              Each lever is applied sequentially to the remaining spend so savings are never double-counted.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}