"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { useATSStore } from "@/store/ats-store";
import { exportAsPDF, exportAsDOCX } from "@/lib/export-resume";

export default function DownloadPage() {
  const { scoreResult, optimizedResume, resumeText } = useATSStore();
  const [tab, setTab] = useState<"optimized" | "original">("optimized");

  const handlePDF = useCallback(() => {
    if (optimizedResume) exportAsPDF(optimizedResume, "resume-optimized.pdf");
  }, [optimizedResume]);

  const handleDOCX = useCallback(async () => {
    if (optimizedResume) await exportAsDOCX(optimizedResume, "resume-optimized.docx");
  }, [optimizedResume]);

  if (!scoreResult || !optimizedResume) {
    return (
      <main className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-slate-600 dark:text-slate-400 mb-4">No optimized resume found. Run the AI optimization first.</p>
          <Link href="/optimize" className="rounded-xl bg-accent-600 px-6 py-3 font-semibold text-white hover:bg-accent-700 transition">
            Go to Optimize
          </Link>
        </div>
      </main>
    );
  }

  const scoreColor = scoreResult.total >= 75 ? "#10b981" : scoreResult.total >= 50 ? "#f59e0b" : "#ef4444";

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <Link href="/optimize" className="text-sm font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400">
          ← Back to optimize
        </Link>

        {/* Success header */}
        <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 dark:border-emerald-800/40 dark:bg-emerald-900/10 p-6 flex items-center gap-5">
          <span className="text-5xl">🎉</span>
          <div>
            <h1 className="text-2xl font-bold text-emerald-800 dark:text-emerald-200">
              Optimization Complete!
            </h1>
            <p className="mt-1 text-sm text-emerald-700 dark:text-emerald-300">
              Your resume now scores <strong>{scoreResult.total}/100</strong>. Download it below.
            </p>
          </div>
          <div className="ml-auto relative h-20 w-20 shrink-0 rounded-full"
            style={{ background: `conic-gradient(${scoreColor} 0deg ${(scoreResult.total / 100) * 360}deg, rgb(226 232 240) ${(scoreResult.total / 100) * 360}deg 360deg)` }}>
            <div className="absolute inset-1.5 flex items-center justify-center rounded-full bg-white dark:bg-slate-900">
              <span className="text-lg font-extrabold" style={{ color: scoreColor }}>{scoreResult.total}</span>
            </div>
          </div>
        </div>

        {/* Sticky download bar */}
        {optimizedResume && (
          <div className="sticky top-14 z-40 mt-4 flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white/90 dark:border-slate-700 dark:bg-slate-900/90 backdrop-blur-sm p-4 shadow-md">
            <button onClick={handlePDF}
              className="flex items-center gap-2 rounded-xl bg-primary-600 px-6 py-3 font-bold text-white shadow hover:bg-primary-700 transition">
              📄 Download PDF
            </button>
            <button onClick={handleDOCX}
              className="flex items-center gap-2 rounded-xl bg-slate-700 px-6 py-3 font-bold text-white shadow hover:bg-slate-800 transition dark:bg-slate-600 dark:hover:bg-slate-500">
              📝 Download DOCX
            </button>
            <div className="ml-auto flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400 self-center">
              <span>Ready to upload to</span>
              <span className="font-semibold text-primary-600 dark:text-primary-400">Jobscan</span>
              <span>&amp;</span>
              <span className="font-semibold text-primary-600 dark:text-primary-400">ResumeWorded</span>
            </div>
          </div>
        )}

        {/* Resume preview tabs */}
        {optimizedResume && (
          <div className="mt-8">
            <div className="flex gap-1 rounded-lg bg-slate-200 dark:bg-slate-700 p-1 w-fit mb-4">
              {(["optimized", "original"] as const).map((t) => (
                <button key={t} onClick={() => setTab(t)}
                  className={`rounded-md px-4 py-1.5 text-sm font-medium transition ${tab === t ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm" : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"}`}>
                  {t === "optimized" ? "✨ Optimized Resume" : "📄 Original Resume"}
                </button>
              ))}
            </div>
            <div className="rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 shadow-sm overflow-hidden">
              <div className="border-b border-slate-100 dark:border-slate-700 px-4 py-3 flex items-center justify-between">
                <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                  {tab === "optimized" ? "AI-optimized version" : "Your original resume"}
                </span>
                <span className="text-xs text-slate-400">
                  {tab === "optimized" ? optimizedResume.length : resumeText.length} characters
                </span>
              </div>
              <pre className="max-h-96 overflow-auto whitespace-pre-wrap p-4 text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                {tab === "optimized"
                  ? (optimizedResume.length > 3000 ? optimizedResume.slice(0, 3000) + "\n\n…[truncated for preview]" : optimizedResume)
                  : (resumeText.length > 3000 ? resumeText.slice(0, 3000) + "\n\n…[truncated for preview]" : resumeText)}
              </pre>
            </div>
          </div>
        )}

        {/* Score breakdown */}
        <div className="mt-8 rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 shadow-sm p-5">
          <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-4">Final Score Breakdown</h3>
          {scoreResult.breakdown.map((b) => {
            const color = b.score >= 75 ? "bg-emerald-500" : b.score >= 50 ? "bg-amber-500" : "bg-red-500";
            return (
              <div key={b.pillar} className="flex items-center gap-3 mb-2">
                <span className="w-36 text-xs text-slate-600 dark:text-slate-400 shrink-0">{b.pillar}</span>
                <div className="flex-1 bg-slate-100 dark:bg-slate-700 rounded-full h-2">
                  <div className={`h-full rounded-full ${color}`} style={{ width: `${b.score}%` }} />
                </div>
                <span className="w-8 text-right text-xs font-semibold text-slate-700 dark:text-slate-300">{b.score}%</span>
              </div>
            );
          })}
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/report" className="inline-flex items-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
            📊 View Score Report
          </Link>
          <Link href="/upload" className="inline-flex items-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700">
            📤 Check another resume
          </Link>
        </div>
      </div>
    </main>
  );
}
