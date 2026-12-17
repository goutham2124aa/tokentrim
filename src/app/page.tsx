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

const MODELS: ModelPricing[] = [
  { id: "gpt-4o", name: "GPT-4o", provider: "OpenAI", inputPer1M: 2.5, outputPer1M: 10.0, tier: "flagship" },
  { id: "gpt-4o-mini", name: "GPT-4o mini", provider: "OpenAI", inputPer1M: 0.15, outputPer1M: 0.6, tier: "small" },
  { id: "claude-sonnet", name: "Claude 3.5 Sonnet", provider: "Anthropic", inputPer1M: 3.0, outputPer1M: 15.0, tier: "flagship" },
  { id: "claude-haiku", name: "Claude 3.5 Haiku", provider: "Anthropic", inputPer1M: 0.8, outputPer1M: 4.0, tier: "small" },
  { id: "gemini-pro", name: "Gemini 1.5 Pro", provider: "Google", inputPer1M: 1.25, outputPer1M: 5.0, tier: "mid" },
  { id: "gemini-flash", name: "Gemini 1.5 Flash", provider: "Google", inputPer1M: 0.075, outputPer1M: 0.3, tier: "small" },
];

export default function HomePage() {
  const [modelId, setModelId] = useState<string>("gpt-4o");
  const [requestsPerMonth, setRequestsPerMonth] = useState<number>(100000);
  const [avgInputTokens, setAvgInputTokens] = useState<number>(1500);
  const [avgOutputTokens, setAvgOutputTokens] = useState<number>(400);

  const [useCaching, setUseCaching] = useState<boolean>(true);
  const [useBatching, setUseBatching] = useState<boolean>(false);
  const [useRouting, setUseRouting] = useState<boolean>(true);
  const [useMeterline, setUseMeterline] = useState<boolean>(true);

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

    // 2. Traffic routing to smaller model for simple queries (saves ~35% of remaining)
    const routingSaving = useRouting && model.tier !== "small" ? runningCost * 0.35 : 0;
    runningCost -= routingSaving;

    // 3. Batch API discount (saves ~25% of remaining non-urgent traffic)
    const batchingSaving = useBatching ? runningCost * 0.25 : 0;
    runningCost -= batchingSaving;

    // 4. Meterline 20% committed-capacity discount (applied last to avoid double-counting)
    const meterlineSaving = useMeterline ? runningCost * 0.2 : 0;
    runningCost -= meterlineSaving;

    const totalSavings = baselineTotal - runningCost;
    const savingsPct = baselineTotal > 0 ? (totalSavings / baselineTotal) * 100 : 0;

    return {
      model,
      baselineTotal,
      cachingSaving,
      routingSaving,
      batchingSaving,
      meterlineSaving,
      finalTotal: runningCost,
      totalSavings,
      savingsPct,
    };
  }, [modelId, requestsPerMonth, avgInputTokens, avgOutputTokens, useCaching, useBatching, useRouting, useMeterline]);

  const fmt = (n: number) =>
    n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 py-10 px-4">
      <div className="max-w-4xl mx-auto space-y-8">
        <header className="text-center space-y-2">
          <span className="inline-block rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
            Meterline · TokenTrim
          </span>
          <h1 className="text-3xl font-bold tracking-tight">LLM Cost Optimizer</h1>
          <p className="text-slate-600">
            Estimate your monthly API spend and see non-double-counted savings across optimization levers.
          </p>
        </header>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Workload Form */}
          <section className="rounded-xl bg-white p-6 shadow-sm border border-slate-200 space-y-5">
            <h2 className="text-lg font-semibold">Workload Details</h2>

            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700" htmlFor="model">
                Current Model
              </label>
              <select
                id="model"
                value={modelId}
                onChange={(e) => setModelId(e.target.value)}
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
                onChange={(e) => setRequestsPerMonth(Math.max(0, Number(e.target.value)))}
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
                  onChange={(e) => setAvgInputTokens(Math.max(0, Number(e.target.value)))}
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
                  onChange={(e) => setAvgOutputTokens(Math.max(0, Number(e.target.value)))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-2 space-y-2 border-t border-slate-100">
              <p className="text-sm font-medium text-slate-700">Optimization Levers</p>
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input type="checkbox" checked={useCaching} onChange={(e) => setUseCaching(e.target.checked)} />
                Prompt caching (~40% input savings)
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input type="checkbox" checked={useRouting} onChange={(e) => setUseRouting(e.target.checked)} />
                Smart traffic routing (35% off remaining)
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input type="checkbox" checked={useBatching} onChange={(e) => setUseBatching(e.target.checked)} />
                Batch API for async jobs (25% off remaining)
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input type="checkbox" checked={useMeterline} onChange={(e) => setUseMeterline(e.target.checked)} />
                Meterline committed capacity (20% off remaining)
              </label>
            </div>
          </section>

          {/* Results Summary */}
          <section className="rounded-xl bg-white p-6 shadow-sm border border-slate-200 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">Monthly Cost Breakdown</h2>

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

              <div className="space-y-2 text-sm pt-2">
                <div className="flex justify-between text-slate-600">
                  <span>Prompt caching</span>
                  <span className="font-medium text-emerald-700">-{fmt(breakdown.cachingSaving)}</span>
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