"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  MODELS,
  QUALITY_LABELS,
  QualityRequirement,
  TASK_LABELS,
  TaskType,
} from "@/lib/models";
import { WorkloadLine, calculateReport } from "@/lib/costEngine";

const STORAGE_KEY = "tokentrim_workloads_v2";
const INR_RATE = 84;

const DEFAULT_LINES: WorkloadLine[] = [
  {
    id: "line-1",
    label: "Support Bot",
    modelId: "gpt-6.1-sol",
    requestsPerMonth: 100_000,
    avgInputTokens: 1500,
    avgOutputTokens: 400,
    taskType: "chat",
    qualityReq: "good_enough",
    repeatedPrefixPct: 45,
    batchableSharePct: 0,
    inferredFields: [],
  },
];

export default function HomePage() {
  const [currency, setCurrency] = useState<"USD" | "INR">("USD");
  const [lines, setLines] = useState<WorkloadLine[]>(DEFAULT_LINES);
  const [hydrated, setHydrated] = useState(false);

  // Plain-English AI intake state
  const [plainText, setPlainText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [parseMessage, setParseMessage] = useState<string | null>(null);
  const [parseIsError, setParseIsError] = useState(false);

  // Lead capture state
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState("");
  const [leadSubmitted, setLeadSubmitted] = useState(false);

  // Load persisted state from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) setLines(parsed);
      }
    } catch {
      // ignore corrupted storage
    }
    setHydrated(true);
  }, []);

  // Save state across reloads
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // ignore storage quota errors
    }
  }, [lines, hydrated]);

  const report = useMemo(() => calculateReport(lines), [lines]);

  const fmt = (usd: number) => {
    const val = currency === "INR" ? usd * INR_RATE : usd;
    const sym = currency === "INR" ? "₹" : "$";
    return `${sym}${val.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const updateLine = (id: string, patch: Partial<WorkloadLine>) => {
    setLines((prev) =>
      prev.map((l) => (l.id === id ? { ...l, ...patch } : l))
    );
  };

  const addLine = () => {
    setLines((prev) => [
      ...prev,
      {
        id: `line-${Date.now()}`,
        label: `Workload ${prev.length + 1}`,
        modelId: "claude-sonnet-5.5",
        requestsPerMonth: 50_000,
        avgInputTokens: 1000,
        avgOutputTokens: 300,
        taskType: "summarisation",
        qualityReq: "good_enough",
        repeatedPrefixPct: 20,
        batchableSharePct: 40,
        inferredFields: [],
      },
    ]);
  };

  const removeLine = (id: string) => {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((l) => l.id !== id));
  };

  const handleParse = async () => {
    if (!plainText.trim()) return;
    setParsing(true);
    setParseMessage(null);
    setParseIsError(false);

    try {
      const res = await fetch("/api/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: plainText }),
      });
      const data = await res.json();

      if (!res.ok || data.fallback || !Array.isArray(data.lines)) {
        setParseIsError(true);
        setParseMessage(
          data.error ||
            "Could not parse with AI right now. Please edit the manual form below."
        );
      } else {
        setLines(data.lines);
        setParseMessage(
          "Extracted! Review and edit the fields below (amber badges mark inferred defaults)."
        );
      }
    } catch {
      setParseIsError(true);
      setParseMessage(
        "AI intake timed out or failed. You can still use the manual form below."
      );
    } finally {
      setParsing(false);
    }
  };

  const handleCopyReport = () => {
    const summary = [
      `TokenTrim LLM Cost Report`,
      `Current Monthly Spend: ${fmt(report.currentMonthlyTotal)}`,
      `Optimized Monthly Spend: ${fmt(report.optimizedMonthlyTotal)}`,
      `Monthly Savings: ${fmt(report.totalMonthlySavings)}`,
      `Annual Savings: ${fmt(report.annualSavings)}`,
      "",
      ...report.lines.map(
        (r) =>
          `- ${r.line.label}: ${r.currentModel.name} (${fmt(
            r.currentMonthlyCost
          )}) -> ${r.recommendedModel.name} (${fmt(
            r.optimizedMonthlyCost
          )}) | Save ${fmt(r.totalMonthlySavings)}/mo`
      ),
    ].join("\n");
    navigator.clipboard.writeText(summary);
  };

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    // Wire this to /api/leads (Supabase/Neon + Resend) in Step 4
    setLeadSubmitted(true);
  };

  const levers = [
    { label: "Model Downgrade", value: report.leverTotals.downgrade, color: "bg-indigo-500" },
    { label: "Prompt Caching", value: report.leverTotals.caching, color: "bg-blue-500" },
    { label: "Smart Routing", value: report.leverTotals.routing, color: "bg-cyan-500" },
    { label: "Batch Pricing", value: report.leverTotals.batch, color: "bg-teal-500" },
    { label: "Meterline (20%)", value: report.leverTotals.meterline, color: "bg-emerald-500" },
  ];
  const maxLever = Math.max(...levers.map((l) => l.value), 1);

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 pb-16">
      <div className="max-w-6xl mx-auto px-4 pt-8 space-y-6">
        {/* Header */}
        <header className="text-center space-y-3">
          <div className="flex items-center justify-center gap-3">
            <span className="px-3 py-1 rounded-full bg-indigo-100 text-indigo-700 text-xs font-semibold">
              Meterline · TokenTrim
            </span>
            <div className="inline-flex rounded-full border border-slate-200 bg-white p-0.5 text-xs font-medium">
              <button
                onClick={() => setCurrency("USD")}
                className={`px-3 py-1 rounded-full transition ${
                  currency === "USD" ? "bg-slate-900 text-white" : "text-slate-600"
                }`}
              >
                USD ($)
              </button>
              <button
                onClick={() => setCurrency("INR")}
                className={`px-3 py-1 rounded-full transition ${
                  currency === "INR" ? "bg-slate-900 text-white" : "text-slate-600"
                }`}
              >
                INR (₹)
              </button>
            </div>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
            LLM Cost Optimizer
          </h1>
          <p className="text-slate-600 max-w-2xl mx-auto text-sm sm:text-base">
            Describe your LLM workload in plain English or fill in the lines below. All cost
            calculations are deterministic, sequential, and non-double-counted.
          </p>
        </header>

        {/* Plain-English AI Intake */}
        <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-800">
              Plain-English Intake (optional AI helper)
            </h2>
            <span className="text-xs text-slate-500">
              AI only extracts fields — zero AI in the math
            </span>
          </div>
          <div className="flex flex-col sm:flex-row gap-3">
            <textarea
              rows={2}
              value={plainText}
              onChange={(e) => setPlainText(e.target.value)}
              maxLength={1500}
              placeholder='e.g., "We run a customer support bot on GPT-6.1 Sol with 100k requests/mo, ~1500 input tokens (half is a repeated system prompt), plus nightly summarisation of 20k docs on Claude Opus 5.5 that can wait 24h."'
              className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              onClick={handleParse}
              disabled={parsing || !plainText.trim()}
              className="px-5 py-2 rounded-xl bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 shrink-0"
            >
              {parsing ? "Parsing..." : "Parse Workload"}
            </button>
          </div>
          {parseMessage && (
            <p
              className={`text-xs rounded-lg px-3 py-2 ${
                parseIsError
                  ? "bg-amber-50 text-amber-800 border border-amber-200"
                  : "bg-emerald-50 text-emerald-800 border border-emerald-200"
              }`}
            >
              {parseMessage}
            </p>
          )}
        </section>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Multi-line Workload Editor */}
          <section className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Workload Lines ({lines.length})</h2>
              <button
                onClick={addLine}
                className="text-xs font-medium px-3 py-1.5 rounded-lg border border-indigo-200 text-indigo-700 bg-indigo-50 hover:bg-indigo-100"
              >
                + Add Workload Line
              </button>
            </div>

            {lines.map((line) => {
              const isInferred = (field: string) =>
                line.inferredFields?.includes(field);
              return (
                <div
                  key={line.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      value={line.label}
                      onChange={(e) => updateLine(line.id, { label: e.target.value })}
                      className="font-semibold text-base bg-transparent border-b border-transparent focus:border-indigo-500 focus:outline-none w-full"
                    />
                    {lines.length > 1 && (
                      <button
                        onClick={() => removeLine(line.id)}
                        className="text-xs text-rose-600 hover:underline shrink-0"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-600 flex items-center gap-2 mb-1">
                      Current Model
                      {isInferred("modelId") && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px]">
                          inferred
                        </span>
                      )}
                    </label>
                    <select
                      value={line.modelId}
                      onChange={(e) => updateLine(line.id, { modelId: e.target.value })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm bg-white"
                    >
                      {MODELS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.provider}
                          {m.hostedBy ? ` (${m.hostedBy})` : ""} — {m.name} (${m.inputPer1M} / $
                          {m.outputPer1M} per 1M)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-slate-600 mb-1 block">
                        Task Type
                      </label>
                      <select
                        value={line.taskType}
                        onChange={(e) =>
                          updateLine(line.id, { taskType: e.target.value as TaskType })
                        }
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm bg-white"
                      >
                        {Object.entries(TASK_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-600 mb-1 block">
                        Quality Requirement
                      </label>
                      <select
                        value={line.qualityReq}
                        onChange={(e) =>
                          updateLine(line.id, {
                            qualityReq: e.target.value as QualityRequirement,
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-sm bg-white"
                      >
                        {Object.entries(QUALITY_LABELS).map(([k, v]) => (
                          <option key={k} value={k}>
                            {v}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="text-xs font-medium text-slate-600 mb-1 block">
                        Req / mo
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={line.requestsPerMonth}
                        onChange={(e) =>
                          updateLine(line.id, {
                            requestsPerMonth: Math.max(1, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-600 mb-1 block">
                        Avg Input tok
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={line.avgInputTokens}
                        onChange={(e) =>
                          updateLine(line.id, {
                            avgInputTokens: Math.max(1, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-600 mb-1 block">
                        Avg Output tok
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={line.avgOutputTokens}
                        onChange={(e) =>
                          updateLine(line.id, {
                            avgOutputTokens: Math.max(1, Number(e.target.value) || 0),
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-3 pt-1">
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-600">Repeated prefix (caching)</span>
                        <span className="font-semibold">{line.repeatedPrefixPct}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={line.repeatedPrefixPct}
                        onChange={(e) =>
                          updateLine(line.id, { repeatedPrefixPct: Number(e.target.value) })
                        }
                        className="w-full accent-indigo-600"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-slate-600">Can wait 24h (batch pricing)</span>
                        <span className="font-semibold">{line.batchableSharePct}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={line.batchableSharePct}
                        onChange={(e) =>
                          updateLine(line.id, { batchableSharePct: Number(e.target.value) })
                        }
                        className="w-full accent-indigo-600"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </section>

          {/* Right: Results Dashboard */}
          <section className="lg:col-span-6 space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold">Cost Breakdown</h2>
                <button
                  onClick={handleCopyReport}
                  className="text-xs px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 font-medium"
                >
                  Copy Report
                </button>
              </div>

              {/* Headline Numbers */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl border border-slate-200 p-3.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    Current / mo
                  </div>
                  <div className="text-xl font-bold mt-1">
                    {fmt(report.currentMonthlyTotal)}
                  </div>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700">
                    Optimized / mo
                  </div>
                  <div className="text-xl font-bold text-emerald-800 mt-1">
                    {fmt(report.optimizedMonthlyTotal)}
                  </div>
                </div>
                <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-indigo-700">
                    Annual Savings
                  </div>
                  <div className="text-xl font-bold text-indigo-800 mt-1">
                    {fmt(report.annualSavings)}
                  </div>
                </div>
              </div>

              {/* Lever Contribution Chart */}
              <div className="space-y-2.5 pt-2">
                <div className="text-xs font-semibold text-slate-700">
                  Savings by Lever (sequential, no double-counting)
                </div>
                {levers.map((l) => (
                  <div key={l.label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-600">{l.label}</span>
                      <span className="font-semibold text-emerald-700">-{fmt(l.value)}</span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${l.color}`}
                        style={{ width: `${Math.max(2, (l.value / maxLever) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Threshold Message */}
              {report.tierMessage === "high_savings" && (
                <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900 space-y-1">
                  <div className="font-semibold">
                    High Savings Detected ({fmt(report.totalMonthlySavings)}/mo)
                  </div>
                  <p className="text-xs">
                    You qualify for Meterline committed capacity pricing (assumed 20% off list).
                    Enter your email below to save this report and book a quick review call.
                  </p>
                </div>
              )}

              {report.tierMessage === "already_efficient" && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-800 space-y-1">
                  <div className="font-semibold">Your setup is already efficient</div>
                  <p className="text-xs text-slate-600">
                    Potential savings are under $50/mo—we won&apos;t invent fake savings. Leave
                    your email below if you want an alert when prices drop for your stack.
                  </p>
                </div>
              )}
            </div>

            {/* Per-line Breakdown & Top 3 Options */}
            <div className="space-y-4">
              {report.lines.map((r) => (
                <div
                  key={r.line.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-semibold text-sm">{r.line.label}</h3>
                    <span className="text-xs font-semibold text-emerald-700">
                      Save {fmt(r.totalMonthlySavings)}/mo
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{r.reason}</p>
                  <div className="text-xs font-medium text-slate-800">
                    {r.currentModel.name} ({fmt(r.currentMonthlyCost)}) →{" "}
                    <span className="text-indigo-700">{r.recommendedModel.name}</span> (
                    {fmt(r.optimizedMonthlyCost)})
                  </div>

                  {/* Top 3 Model Comparison */}
                  <div className="pt-2 border-t border-slate-100 space-y-1.5">
                    <div className="text-[11px] font-semibold uppercase text-slate-500">
                      Top 3 Eligible Models
                    </div>
                    {r.topOptions.map((opt) => (
                      <div
                        key={opt.model.id}
                        className="flex items-start justify-between gap-2 text-xs bg-slate-50 rounded-lg px-2.5 py-2"
                      >
                        <div>
                          <span className="font-semibold">{opt.model.name}</span>{" "}
                          <span className="text-slate-500">({opt.model.tier})</span>
                          <div className="text-[11px] text-slate-500">{opt.tradeoffNote}</div>
                        </div>
                        <div className="font-semibold shrink-0">{fmt(opt.monthlyCost)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Lead Capture (shown ONLY after results) */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-3">
              <h3 className="font-semibold text-base">
                {report.tierMessage === "already_efficient"
                  ? "Notify me when prices drop for my stack"
                  : "Save & share this report"}
              </h3>
              {leadSubmitted ? (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800">
                  Saved! We&apos;ll send your report link to <strong>{email}</strong>.
                </div>
              ) : (
                <form onSubmit={handleLeadSubmit} className="space-y-3">
                  <input
                    required
                    type="email"
                    placeholder="Work email (required)"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      placeholder="Company (optional)"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    />
                    <input
                      placeholder="Role (optional)"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
                    />
                    <select
                      value={spendBand}
                      onChange={(e) => setSpendBand(e.target.value)}
                      className="rounded-lg border border-slate-200 px-2.5 py-2 text-sm bg-white"
                    >
                      <option value="">Spend band (optional)</option>
                      <option value="<500">&lt; $500/mo</option>
                      <option value="500-2k">$500 – $2k/mo</option>
                      <option value="2k-10k">$2k – $10k/mo</option>
                      <option value="10k+">$10k+/mo</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-sm font-medium hover:bg-slate-800"
                  >
                    {report.tierMessage === "high_savings"
                      ? "Email Report & Request Meterline Call"
                      : "Email Me This Report"}
                  </button>
                </form>
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}