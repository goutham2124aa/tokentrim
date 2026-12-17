"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  MODELS,
  ProviderId,
  QualityRequirement,
  TaskType,
} from "@/lib/models";
import { WorkloadLineInput, evaluatePortfolio } from "@/lib/costEngine";

const STORAGE_KEY = "tokentrim_workloads_v5";
const INR_RATE = 84;
const DEFAULT_QUALITY: QualityRequirement = "good-enough";

const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat / Assistant",
  "rag-qa": "RAG / Docs Q&A",
  summarisation: "Summarisation",
  "code-generation": "Code Generation",
  classification: "Classification",
  extraction: "Data Extraction",
};

const QUALITY_LABELS: Record<QualityRequirement, string> = {
  "good-enough": "Good enough",
  "high-accuracy": "High accuracy",
  "must-stay-frontier": "Must stay frontier",
};

const PROVIDER_STYLES: Record<ProviderId, string> = {
  openai: "bg-emerald-50 text-emerald-700 border-emerald-200",
  anthropic: "bg-amber-50 text-amber-800 border-amber-200",
  google: "bg-blue-50 text-blue-700 border-blue-200",
  mistral: "bg-orange-50 text-orange-700 border-orange-200",
  deepseek: "bg-indigo-50 text-indigo-700 border-indigo-200",
  groq: "bg-rose-50 text-rose-700 border-rose-200",
};

const PRESET_COLORS = [
  "hover:border-indigo-400 hover:bg-indigo-50 hover:text-indigo-700",
  "hover:border-violet-400 hover:bg-violet-50 hover:text-violet-700",
  "hover:border-cyan-400 hover:bg-cyan-50 hover:text-cyan-700",
  "hover:border-fuchsia-400 hover:bg-fuchsia-50 hover:text-fuchsia-700",
];

const PRESETS: { label: string; lines: WorkloadLineInput[] }[] = [
  {
    label: "Support Bot",
    lines: [
      {
        id: "preset-support",
        label: "Customer Support Bot",
        modelId: "gpt-5-4",
        requestsPerMonth: 100_000,
        avgInputTokens: 1500,
        avgOutputTokens: 400,
        taskType: "chat",
        qualityRequirement: DEFAULT_QUALITY,
        repeatedPrefixShare: 0.45,
        batchableShare: 0,
      },
    ],
  },
  {
    label: "Multi-Line SaaS",
    lines: [
      {
        id: "preset-chat",
        label: "In-App Assistant",
        modelId: "claude-sonnet-5-5",
        requestsPerMonth: 250_000,
        avgInputTokens: 1800,
        avgOutputTokens: 450,
        taskType: "chat",
        qualityRequirement: DEFAULT_QUALITY,
        repeatedPrefixShare: 0.55,
        batchableShare: 0,
      },
      {
        id: "preset-batch",
        label: "Nightly Summarisation",
        modelId: "gpt-5-4",
        requestsPerMonth: 40_000,
        avgInputTokens: 4000,
        avgOutputTokens: 600,
        taskType: "summarisation",
        qualityRequirement: DEFAULT_QUALITY,
        repeatedPrefixShare: 0.2,
        batchableShare: 0.9,
      },
    ],
  },
  {
    label: "RAG / Docs",
    lines: [
      {
        id: "preset-rag",
        label: "Docs Q&A Engine",
        modelId: "gemini-4-hydrogen",
        requestsPerMonth: 150_000,
        avgInputTokens: 3200,
        avgOutputTokens: 350,
        taskType: "rag-qa",
        qualityRequirement: DEFAULT_QUALITY,
        repeatedPrefixShare: 0.6,
        batchableShare: 0.1,
      },
    ],
  },
  {
    label: "Code Assistant",
    lines: [
      {
        id: "preset-code",
        label: "PR Review & Codegen",
        modelId: "claude-opus-5-5",
        requestsPerMonth: 80_000,
        avgInputTokens: 2800,
        avgOutputTokens: 700,
        taskType: "code-generation",
        qualityRequirement: "must-stay-frontier",
        repeatedPrefixShare: 0.4,
        batchableShare: 0.15,
      },
    ],
  },
];

export default function HomePage() {
  const [currency, setCurrency] = useState<"USD" | "INR">("USD");
  const [lines, setLines] = useState<WorkloadLineInput[]>(PRESETS[0].lines);
  const [hydrated, setHydrated] = useState(false);
  const [copied, setCopied] = useState(false);

  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState("");
  const [savingLead, setSavingLead] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [leadError, setLeadError] = useState<string | null>(null);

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

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // ignore storage errors
    }
  }, [lines, hydrated]);

  const portfolio = useMemo(() => evaluatePortfolio(lines), [lines]);

  const currentSpend = Number(portfolio?.currentMonthlySpend ?? 0);
  const totalSavings = Number(portfolio?.totalMonthlySavings ?? 0);
  const optimizedSpend = Number(portfolio?.optimizedMonthlySpend ?? 0);
  const annualSavings = Number(
    portfolio?.totalAnnualSavings ?? totalSavings * 12
  );

  const savedPct =
    currentSpend > 0
      ? Math.min(100, Math.max(0, (totalSavings / currentSpend) * 100))
      : 0;
  const remainingPct = Math.max(0, 100 - savedPct);

  const fmt = (usd?: number) => {
    const safeUsd = typeof usd === "number" && Number.isFinite(usd) ? usd : 0;
    const val = currency === "INR" ? safeUsd * INR_RATE : safeUsd;
    const sym = currency === "INR" ? "₹" : "$";
    return `${sym}${val.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  const updateLine = (id: string, patch: Partial<WorkloadLineInput>) => {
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
        modelId: "claude-sonnet-5-5",
        requestsPerMonth: 50_000,
        avgInputTokens: 1000,
        avgOutputTokens: 300,
        taskType: "summarisation",
        qualityRequirement: DEFAULT_QUALITY,
        repeatedPrefixShare: 0.2,
        batchableShare: 0.4,
      },
    ]);
  };

  const removeLine = (id: string) => {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((l) => l.id !== id));
  };

  const handleCopyReport = () => {
    const summary = [
      "TokenTrim LLM Cost Report",
      `Current Monthly Spend: ${fmt(currentSpend)}`,
      `Optimized Monthly Spend: ${fmt(optimizedSpend)}`,
      `Monthly Savings: ${fmt(totalSavings)} (${savedPct.toFixed(1)}%)`,
      `Annual Savings: ${fmt(annualSavings)}`,
      "",
      ...(portfolio?.lines ?? []).map((r, idx) => {
        const lbl =
          lines.find((l) => l.id === r.lineId)?.label ?? `Workload ${idx + 1}`;
        return `- ${lbl}: ${r.currentModel?.name ?? "Current"} (${fmt(
          r.currentMonthlyCost
        )}) -> ${r.recommendedModel?.name ?? "Recommended"} (${fmt(
          r.optimizedMonthlyCost
        )}) | Save ${fmt(r.totalMonthlySavings)}/mo`;
      }),
    ].join("\n");
    navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleLeadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSavingLead(true);
    setLeadError(null);

    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines,
          lead: {
            email: email.trim(),
            company: company.trim() || undefined,
            role: role.trim() || undefined,
            spendBand: spendBand || undefined,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        setLeadError(data.error || "Could not save report. Please try again.");
      } else {
        setShareUrl(data.url);
      }
    } catch {
      setLeadError("Network error saving report. Please try again.");
    } finally {
      setSavingLead(false);
    }
  };

  const leverTotals = portfolio?.leverTotals ?? {
    downgrade: 0,
    caching: 0,
    batch: 0,
    routing: 0,
    meterline: 0,
  };

  const levers = [
    {
      label: "Model Downgrade",
      value: Number(leverTotals.downgrade ?? 0),
      bar: "bg-gradient-to-r from-indigo-500 to-violet-500",
      dot: "bg-indigo-500",
    },
    {
      label: "Prompt Caching",
      value: Number(leverTotals.caching ?? 0),
      bar: "bg-gradient-to-r from-sky-500 to-blue-500",
      dot: "bg-sky-500",
    },
    {
      label: "Batch Pricing",
      value: Number(leverTotals.batch ?? 0),
      bar: "bg-gradient-to-r from-teal-400 to-emerald-500",
      dot: "bg-teal-400",
    },
    {
      label: "Smart Routing",
      value: Number(leverTotals.routing ?? 0),
      bar: "bg-gradient-to-r from-fuchsia-500 to-pink-500",
      dot: "bg-fuchsia-500",
    },
    {
      label: "Meterline (20%)",
      value: Number(leverTotals.meterline ?? 0),
      bar: "bg-gradient-to-r from-amber-400 to-orange-500",
      dot: "bg-amber-400",
    },
  ];
  const maxLever = Math.max(...levers.map((l) => l.value), 1);

  return (
    <div className="min-h-screen relative overflow-x-clip bg-slate-50 text-slate-900">
      {/* Ambient Color Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 -top-24 -z-0 h-[420px] bg-[radial-gradient(ellipse_at_top_left,_rgba(99,102,241,0.18),_transparent_50%),radial-gradient(ellipse_at_top_right,_rgba(16,185,129,0.16),_transparent_50%),radial-gradient(ellipse_at_top,_rgba(232,121,249,0.12),_transparent_60%)]"
      />

      {/* Top App Bar */}
      <nav className="sticky top-0 z-30 border-b border-indigo-100/80 bg-white/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-fuchsia-600 text-white flex items-center justify-center text-xs font-bold shadow-sm shadow-indigo-500/30">
              TT
            </div>
            <span className="font-bold tracking-tight text-slate-950 text-sm sm:text-base">
              TokenTrim
            </span>
            <span className="hidden sm:inline-flex items-center px-2.5 py-0.5 rounded-full bg-gradient-to-r from-indigo-50 to-violet-50 text-indigo-700 text-[11px] font-semibold border border-indigo-200/80">
              18 Models · 6 Providers
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <div
              role="group"
              aria-label="Currency selector"
              className="inline-flex rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 text-xs font-semibold"
            >
              <button
                type="button"
                onClick={() => setCurrency("USD")}
                className={`px-2.5 py-1 rounded-md transition ${
                  currency === "USD"
                    ? "bg-white text-indigo-700 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                USD
              </button>
              <button
                type="button"
                onClick={() => setCurrency("INR")}
                className={`px-2.5 py-1 rounded-md transition ${
                  currency === "INR"
                    ? "bg-white text-indigo-700 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                INR
              </button>
            </div>
            <button
              type="button"
              onClick={handleCopyReport}
              className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-semibold hover:from-indigo-700 hover:to-violet-700 shadow-sm shadow-indigo-500/25 transition"
            >
              {copied ? "Copied ✓" : "Copy Report"}
            </button>
          </div>
        </div>
      </nav>

      <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {/* Title + Colorful Presets */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight bg-gradient-to-r from-slate-950 via-indigo-800 to-violet-700 bg-clip-text text-transparent">
              LLM Cost Optimizer
            </h1>
            <p className="text-sm text-slate-600">
              Deterministic, sequential modeling across downgrade, caching,
              batching, routing, and Meterline capacity.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {PRESETS.map((p, idx) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setLines(p.lines)}
                className={`text-xs px-3.5 py-1.5 rounded-full border border-slate-200 bg-white/90 text-slate-700 transition font-semibold shadow-sm ${
                  PRESET_COLORS[idx % PRESET_COLORS.length]
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Main Workspace Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Workload Configuration Cards */}
          <section className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                Workloads
                <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-xs font-semibold">
                  {lines.length}
                </span>
              </h2>
              <button
                type="button"
                onClick={addLine}
                className="text-xs font-semibold px-3.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition"
              >
                + Add Workload
              </button>
            </div>

            {lines.map((line, idx) => {
              const prefixPct = Math.round(
                (line.repeatedPrefixShare ?? 0) * 100
              );
              const batchPct = Math.round((line.batchableShare ?? 0) * 100);
              const evaluated = portfolio?.lines?.find(
                (r) => r.lineId === line.id
              );
              const selectedModel = MODELS.find((m) => m.id === line.modelId);
              const providerBadge = selectedModel
                ? PROVIDER_STYLES[selectedModel.provider]
                : "bg-slate-100 text-slate-700 border-slate-200";

              return (
                <div
                  key={line.id}
                  className="bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md hover:border-indigo-200 transition overflow-hidden"
                >
                  <div className="px-4 py-3 border-b border-slate-100 bg-gradient-to-r from-slate-50 via-white to-indigo-50/40 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      {selectedModel && (
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wide shrink-0 ${providerBadge}`}
                        >
                          {selectedModel.provider}
                        </span>
                      )}
                      <input
                        aria-label="Workload name"
                        value={line.label ?? `Workload ${idx + 1}`}
                        onChange={(e) =>
                          updateLine(line.id, { label: e.target.value })
                        }
                        className="font-bold text-sm text-slate-900 bg-transparent focus:outline-none w-full truncate"
                      />
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {evaluated && (
                        <span className="px-2.5 py-0.5 rounded-full bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold tabular-nums">
                          -{fmt(evaluated.totalMonthlySavings)}/mo
                        </span>
                      )}
                      {lines.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeLine(line.id)}
                          className="text-xs font-medium text-rose-500 hover:text-rose-700 transition px-1"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="p-4 space-y-4">
                    <div>
                      <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-2 mb-1.5">
                        Current Model
                      </label>
                      <select
                        aria-label="Current model"
                        value={line.modelId}
                        onChange={(e) =>
                          updateLine(line.id, { modelId: e.target.value })
                        }
                        className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                      >
                        {MODELS.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.providerName} — {m.name} (${m.inputPer1M} / $
                            {m.outputPer1M} per 1M)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5 block">
                          Task Type
                        </label>
                        <select
                          aria-label="Task type"
                          value={line.taskType}
                          onChange={(e) =>
                            updateLine(line.id, {
                              taskType: e.target.value as TaskType,
                            })
                          }
                          className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                        >
                          {Object.entries(TASK_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5 block">
                          Quality Bar
                        </label>
                        <select
                          aria-label="Quality requirement"
                          value={line.qualityRequirement}
                          onChange={(e) =>
                            updateLine(line.id, {
                              qualityRequirement: e.target
                                .value as QualityRequirement,
                            })
                          }
                          className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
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
                        <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5 block">
                          Req / mo
                        </label>
                        <input
                          aria-label="Requests per month"
                          type="number"
                          min={1}
                          value={line.requestsPerMonth}
                          onChange={(e) =>
                            updateLine(line.id, {
                              requestsPerMonth: Math.max(
                                1,
                                Number(e.target.value) || 0
                              ),
                            })
                          }
                          className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-sm tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5 block">
                          Input tok
                        </label>
                        <input
                          aria-label="Average input tokens"
                          type="number"
                          min={1}
                          value={line.avgInputTokens}
                          onChange={(e) =>
                            updateLine(line.id, {
                              avgInputTokens: Math.max(
                                1,
                                Number(e.target.value) || 0
                              ),
                            })
                          }
                          className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-sm tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5 block">
                          Output tok
                        </label>
                        <input
                          aria-label="Average output tokens"
                          type="number"
                          min={1}
                          value={line.avgOutputTokens}
                          onChange={(e) =>
                            updateLine(line.id, {
                              avgOutputTokens: Math.max(
                                1,
                                Number(e.target.value) || 0
                              ),
                            })
                          }
                          className="w-full rounded-xl border border-slate-200 px-2.5 py-1.5 text-sm tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                      <div>
                        <div className="flex justify-between text-xs mb-1.5">
                          <span className="text-sky-700 font-semibold">
                            Prompt caching
                          </span>
                          <span className="font-bold text-slate-900 tabular-nums">
                            {prefixPct}%
                          </span>
                        </div>
                        <input
                          aria-label="Repeated prefix percentage"
                          type="range"
                          min={0}
                          max={100}
                          value={prefixPct}
                          onChange={(e) =>
                            updateLine(line.id, {
                              repeatedPrefixShare: Number(e.target.value) / 100,
                            })
                          }
                          className="w-full accent-sky-500 cursor-pointer"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-xs mb-1.5">
                          <span className="text-teal-700 font-semibold">
                            Batchable (24h)
                          </span>
                          <span className="font-bold text-slate-900 tabular-nums">
                            {batchPct}%
                          </span>
                        </div>
                        <input
                          aria-label="Batchable share percentage"
                          type="range"
                          min={0}
                          max={100}
                          value={batchPct}
                          onChange={(e) =>
                            updateLine(line.id, {
                              batchableShare: Number(e.target.value) / 100,
                            })
                          }
                          className="w-full accent-teal-500 cursor-pointer"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Monthly Savings Summary (Bottom of Left Column) */}
            <div className="rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 p-[1px] shadow-md shadow-emerald-500/15">
              <div className="rounded-[15px] bg-white px-5 py-4 flex items-center justify-between gap-4">
                <div>
                  <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                    Total Monthly Savings
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {fmt(currentSpend)} →{" "}
                    <span className="font-semibold text-slate-800">
                      {fmt(optimizedSpend)}
                    </span>{" "}
                    / mo
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-extrabold tracking-tight tabular-nums bg-gradient-to-r from-emerald-600 to-teal-600 bg-clip-text text-transparent">
                    {fmt(totalSavings)}
                  </div>
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold tabular-nums">
                    -{savedPct.toFixed(1)}% / mo
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Right: Sticky Executive Results Panel */}
          <section className="lg:col-span-6 space-y-4 lg:sticky lg:top-20">
            {/* Colorful Gradient Hero Card */}
            <div className="rounded-2xl bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-950 text-white p-6 shadow-xl shadow-indigo-950/20 space-y-5 border border-indigo-500/30">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-indigo-200">
                    Estimated Monthly Savings
                  </div>
                  <div className="text-4xl font-extrabold tracking-tight tabular-nums mt-1 bg-gradient-to-r from-emerald-300 via-teal-200 to-cyan-300 bg-clip-text text-transparent">
                    {fmt(totalSavings)}
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-400/20 border border-emerald-400/40 text-emerald-200 text-xs font-bold tabular-nums shadow-sm">
                  -{savedPct.toFixed(1)}% spend
                </span>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-4 border-t border-white/10">
                <div className="rounded-xl bg-white/5 p-3 border border-white/10">
                  <div className="text-[11px] text-indigo-200">Current / mo</div>
                  <div className="text-base sm:text-lg font-bold tabular-nums mt-0.5 text-white">
                    {fmt(currentSpend)}
                  </div>
                </div>
                <div className="rounded-xl bg-emerald-500/15 p-3 border border-emerald-400/25">
                  <div className="text-[11px] text-emerald-200">
                    Optimized / mo
                  </div>
                  <div className="text-base sm:text-lg font-bold tabular-nums mt-0.5 text-emerald-300">
                    {fmt(optimizedSpend)}
                  </div>
                </div>
                <div className="rounded-xl bg-fuchsia-500/15 p-3 border border-fuchsia-400/25">
                  <div className="text-[11px] text-fuchsia-200">
                    Annual Savings
                  </div>
                  <div className="text-base sm:text-lg font-bold tabular-nums mt-0.5 text-fuchsia-200">
                    {fmt(annualSavings)}
                  </div>
                </div>
              </div>

              {/* Multi-Color Stacked Spend Bar */}
              <div className="space-y-1.5">
                <div className="h-3 w-full rounded-full bg-white/10 overflow-hidden flex">
                  <div
                    className="h-full bg-slate-300/80 transition-all duration-300"
                    style={{ width: `${remainingPct}%` }}
                  />
                  {levers.map((l) => {
                    const pct =
                      currentSpend > 0 ? (l.value / currentSpend) * 100 : 0;
                    if (pct <= 0) return null;
                    return (
                      <div
                        key={l.label}
                        className={`h-full ${l.bar} transition-all duration-300`}
                        style={{ width: `${pct}%` }}
                      />
                    );
                  })}
                </div>
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-indigo-100/80 pt-1">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-slate-300" />
                    Remaining ({remainingPct.toFixed(0)}%)
                  </span>
                  {levers
                    .filter((l) => l.value > 0)
                    .map((l) => (
                      <span
                        key={l.label}
                        className="inline-flex items-center gap-1.5"
                      >
                        <span className={`h-2 w-2 rounded-full ${l.dot}`} />
                        {l.label}
                      </span>
                    ))}
                </div>
              </div>
            </div>

            {/* Colorful Lever Waterfall */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Savings Waterfall (sequential)
                </h2>
                <span className="text-[11px] font-medium text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                  Zero double-counting
                </span>
              </div>
              <div className="space-y-3">
                {levers.map((l) => (
                  <div key={l.label} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-700 font-semibold flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${l.dot}`} />
                        {l.label}
                      </span>
                      <span className="font-bold text-slate-900 tabular-nums">
                        {l.value > 0 ? `-${fmt(l.value)}` : fmt(0)}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${l.bar} transition-all duration-300`}
                        style={{
                          width:
                            l.value > 0
                              ? `${Math.max(4, (l.value / maxLever) * 100)}%`
                              : "0%",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Threshold Callouts */}
            {portfolio?.calloutMode === "meterline-upsell" && (
              <div className="rounded-2xl border border-emerald-300 bg-gradient-to-r from-emerald-50 via-teal-50 to-cyan-50 p-4 text-emerald-950 space-y-1 shadow-sm">
                <div className="text-sm font-bold text-emerald-900">
                  High savings detected ({fmt(totalSavings)}/mo)
                </div>
                <p className="text-xs text-emerald-800">
                  Qualifies for Meterline committed capacity pricing (20% off
                  list). Save a shareable report link below to review with your
                  team.
                </p>
              </div>
            )}

            {portfolio?.calloutMode === "low-savings-alert" && (
              <div className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-violet-50 p-4 text-indigo-950 space-y-1 shadow-sm">
                <div className="text-sm font-bold">
                  Already running efficiently
                </div>
                <p className="text-xs text-indigo-800">
                  Estimated savings are under $50/mo. Leave your email below for
                  price-drop alerts on your stack.
                </p>
              </div>
            )}

            {/* Per-Line Recommendations */}
            <div className="space-y-3">
              {(portfolio?.lines ?? []).map((r, idx) => {
                const lineLabel =
                  lines.find((l) => l.id === r.lineId)?.label ??
                  `Workload ${idx + 1}`;

                return (
                  <div
                    key={r.lineId || idx}
                    className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden"
                  >
                    <div className="p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-bold text-sm text-slate-900">
                          {lineLabel}
                        </h3>
                        <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full tabular-nums">
                          Save {fmt(r.totalMonthlySavings)}/mo
                        </span>
                      </div>
                      <div className="text-xs font-medium text-slate-700 tabular-nums flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold">
                          {r.currentModel?.name ?? "Current"}
                        </span>
                        <span className="text-indigo-500 font-bold">→</span>
                        <span className="px-2 py-0.5 rounded-md bg-gradient-to-r from-indigo-50 to-violet-50 text-indigo-700 border border-indigo-200 font-bold">
                          {r.recommendedModel?.name ?? "Recommended"}
                        </span>
                        <span className="text-slate-500 ml-auto font-semibold">
                          {fmt(r.currentMonthlyCost)} →{" "}
                          {fmt(r.optimizedMonthlyCost)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        {r.oneSentenceReason}
                      </p>
                    </div>

                    {Array.isArray(r.topThreeOptions) &&
                      r.topThreeOptions.length > 0 && (
                        <div className="border-t border-slate-100 bg-slate-50/70 divide-y divide-slate-100">
                          {r.topThreeOptions.map((opt) => (
                            <div
                              key={opt.model.id}
                              className="px-4 py-2.5 flex items-center justify-between gap-3 text-xs"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`px-1.5 py-0.5 rounded border text-[10px] font-bold uppercase ${
                                      PROVIDER_STYLES[opt.model.provider] ??
                                      "bg-white text-slate-600 border-slate-200"
                                    }`}
                                  >
                                    {opt.model.provider}
                                  </span>
                                  <span className="font-bold text-slate-900 truncate">
                                    {opt.model.name}
                                  </span>
                                  <span className="text-[10px] font-medium text-slate-500 uppercase">
                                    {opt.model.size}
                                  </span>
                                </div>
                                <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                  {opt.tradeOff}
                                </div>
                              </div>
                              <div className="font-bold text-slate-900 tabular-nums shrink-0">
                                {fmt(opt.monthlyCost)}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                  </div>
                );
              })}
            </div>

            {/* Lead Capture & Shareable Link */}
            <div className="bg-white rounded-2xl border border-indigo-100 p-5 shadow-sm space-y-3">
              <h3 className="font-bold text-sm text-slate-900">
                {portfolio?.calloutMode === "low-savings-alert"
                  ? "Get notified when prices drop"
                  : "Save & share this report"}
              </h3>
              {shareUrl ? (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-xs text-emerald-900 space-y-1.5">
                  <div>
                    Saved! Shareable link ready for <strong>{email}</strong>.
                  </div>
                  <a
                    href={shareUrl}
                    className="inline-block font-bold text-indigo-700 underline break-all"
                  >
                    Open Report ({shareUrl}) →
                  </a>
                </div>
              ) : (
                <form onSubmit={handleLeadSubmit} className="space-y-2.5">
                  <input
                    required
                    type="email"
                    placeholder="Work email (required)"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      placeholder="Company"
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                    />
                    <input
                      placeholder="Role"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                    />
                    <select
                      aria-label="Monthly LLM spend band"
                      value={spendBand}
                      onChange={(e) => setSpendBand(e.target.value)}
                      className="rounded-xl border border-slate-200 px-2.5 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                    >
                      <option value="">Spend band</option>
                      <option value="<500">&lt; $500/mo</option>
                      <option value="500-2k">$500 – $2k/mo</option>
                      <option value="2k-10k">$2k – $10k/mo</option>
                      <option value="10k+">$10k+/mo</option>
                    </select>
                  </div>
                  {leadError && (
                    <p className="text-xs text-rose-600">{leadError}</p>
                  )}
                  <button
                    type="submit"
                    disabled={savingLead}
                    className="w-full py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 text-white text-sm font-bold hover:opacity-95 disabled:opacity-50 shadow-md shadow-indigo-500/20 transition"
                  >
                    {savingLead
                      ? "Saving report..."
                      : portfolio?.calloutMode === "meterline-upsell"
                      ? "Email Report & Request Meterline Call"
                      : "Generate Shareable Report Link"}
                  </button>
                </form>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}