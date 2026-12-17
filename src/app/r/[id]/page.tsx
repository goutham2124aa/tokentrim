export const instant = false;
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LineCostResult } from "@/lib/costEngine";
import { getPublicReport } from "@/lib/reportStore";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const report = getPublicReport(id);
  if (!report) {
    return { title: "Report Not Found · TokenTrim" };
  }

  const monthly = report.portfolio.totalMonthlySavings.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });
  const annual = report.portfolio.totalAnnualSavings.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  });

  const ogUrl = `/api/og?monthly=${encodeURIComponent(monthly)}&annual=${encodeURIComponent(annual)}`;

  return {
    title: `Save ${monthly}/mo (${annual}/yr) · TokenTrim`,
    description: `Estimated LLM API savings report: ${monthly}/mo across ${report.lines.length} workload line(s).`,
    openGraph: {
      title: `Save ${monthly}/mo with TokenTrim`,
      description: `Potential savings of ${annual}/yr on LLM API spend.`,
      images: [ogUrl],
    },
    twitter: {
      card: "summary_large_image",
      title: `Save ${monthly}/mo with TokenTrim`,
      description: `Potential savings of ${annual}/yr on LLM API spend.`,
      images: [ogUrl],
    },
  };
}

export default async function PublicReportPage({ params }: PageProps) {
  const { id } = await params;
  const report = getPublicReport(id);
  if (!report) {
    notFound();
  }

  const fmt = (n: number) =>
    n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900 py-10 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
            Shared TokenTrim Report · {report.id}
          </span>
          <Link href="/" className="text-sm font-medium text-indigo-600 hover:underline">
            Build your own report
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl bg-white p-5 border border-slate-200">
            <p className="text-xs font-semibold uppercase text-slate-500">Current Monthly</p>
            <p className="mt-1 text-2xl font-bold">{fmt(report.portfolio.currentMonthlySpend)}</p>
          </div>
          <div className="rounded-xl bg-white p-5 border border-emerald-200">
            <p className="text-xs font-semibold uppercase text-emerald-700">Optimised Monthly</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">
              {fmt(report.portfolio.optimizedMonthlySpend)}
            </p>
          </div>
          <div className="rounded-xl bg-white p-5 border border-indigo-200">
            <p className="text-xs font-semibold uppercase text-indigo-700">Annual Savings</p>
            <p className="mt-1 text-2xl font-bold text-indigo-700">
              {fmt(report.portfolio.totalAnnualSavings)}/yr
            </p>
          </div>
        </div>

        <div className="rounded-xl bg-white p-6 border border-slate-200 space-y-3">
          <h1 className="text-lg font-semibold">Workload Summary</h1>
          {report.portfolio.lines.map((l: LineCostResult, i: number) => (
            <div key={l.lineId} className="rounded-lg border border-slate-100 p-3 text-sm">
              <div className="font-medium">
                Line {i + 1}: {l.currentModel.name} -&gt; {l.recommendedModel.name} (Saves{" "}
                {fmt(l.totalMonthlySavings)}/mo)
              </div>
              <p className="text-xs text-slate-600 mt-1">{l.oneSentenceReason}</p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
