"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useATSStore } from "@/store/ats-store";
import { computeATSScore } from "@/lib/ats-scoring";

const LOADING_STEPS = [
  "Reading your resume…",
  "Analyzing job description keywords…",
  "Identifying gaps and opportunities…",
  "Rewriting experience bullets…",
  "Adding missing keywords naturally…",
  "Finalizing optimized resume…",
];

export default function OptimizePage() {
  const router = useRouter();
  const { resumeText, jobDescription, scoreResult, setOptimizedResume, setScoreResult } = useATSStore();
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const runOptimize = useCallback(async () => {
    if (!resumeText || !jobDescription || !scoreResult) {
      setError("Missing resume, JD, or score. Start from Upload.");
      return;
    }
    setLoading(true);
    setError(null);
    setLoadingStep(0);

    // Cycle through loading steps for UX
    const interval = setInterval(() => {
      setLoadingStep((s) => Math.min(s + 1, LOADING_STEPS.length - 1));
    }, 2500);

    try {
      const res = await fetch("/api/optimize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeText, jobDescription, scoreResult }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Optimization failed");
      setOptimizedResume(data.optimizedResume);
      const newScore = computeATSScore(data.optimizedResume, jobDescription);
      setScoreResult(newScore);
      router.push("/download");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Optimization failed");
    } finally {
      clearInterval(interval);
      setLoading(false);
    }
  }, [resumeText, jobDescription, scoreResult, setOptimizedResume, setScoreResult, router]);

  if (!scoreResult) {
    return (
      <main className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-slate-600 dark:text-slate-400 mb-4">No score yet. Get your ATS score first.</p>
          <Link href="/upload" className="rounded-xl bg-primary-600 px-6 py-3 font-semibold text-white hover:bg-primary-700 transition">
            Go to Upload
          </Link>
        </div>
      </main>
    );
  }

  const scoreColor = scoreResult.total >= 75 ? "#10b981" : scoreResult.total >= 50 ? "#f59e0b" : "#ef4444";

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <Link href="/report" className="text-sm font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400">
          ← Back to report
        </Link>
        <h1 className="mt-6 text-2xl font-bold text-slate-900 dark:text-white">AI Resume Optimization</h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          AI will rewrite your resume to add missing keywords and improve alignment — without changing any facts.
        </p>

        {/* Current score card */}
        <div className="mt-6 rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 shadow-sm p-6 flex items-center gap-6">
          <div className="relative h-24 w-24 shrink-0 rounded-full border-[6px] border-slate-200 dark:border-slate-700"
            style={{ background: `conic-gradient(${scoreColor} 0deg ${(scoreResult.total / 100) * 360}deg, rgb(226 232 240) ${(scoreResult.total / 100) * 360}deg 360deg)` }}>
            <div className="absolute inset-1.5 flex items-center justify-center rounded-full bg-white dark:bg-slate-900">
              <span className="text-xl font-extrabold" style={{ color: scoreColor }}>{scoreResult.total}</span>
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">Current Score</p>
            <p className="text-lg font-bold text-slate-800 dark:text-slate-200">{scoreResult.total}/100</p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">AI will try to push this significantly higher.</p>
          </div>
        </div>

        {/* What AI does */}
        <div className="mt-6 rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 shadow-sm p-5">
          <h3 className="font-semibold text-slate-800 dark:text-slate-200 mb-3">What the AI does (Llama 3.3)</h3>
          <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
            {[
              "Weaves missing JD keywords into your existing bullets naturally",
              "Strengthens quantifiable achievements where plausible",
              "Ensures ATS-friendly formatting and section structure",
              "Never fabricates facts, titles, companies, or dates",
            ].map((item) => (
              <li key={item} className="flex gap-2"><span className="text-emerald-500 shrink-0">✓</span>{item}</li>
            ))}
          </ul>
        </div>

        {/* Loading state */}
        {loading && (
          <div className="mt-6 rounded-xl border border-accent-200 bg-accent-50 dark:border-accent-800/40 dark:bg-accent-900/10 p-6 text-center">
            <div className="flex justify-center mb-3">
              <div className="h-8 w-8 rounded-full border-2 border-accent-500 border-t-transparent animate-spin" />
            </div>
            <p className="text-sm font-medium text-accent-700 dark:text-accent-300">{LOADING_STEPS[loadingStep]}</p>
            <div className="mt-3 flex gap-1 justify-center">
              {LOADING_STEPS.map((_, i) => (
                <div key={i} className={`h-1.5 w-1.5 rounded-full transition-all ${i <= loadingStep ? "bg-accent-500" : "bg-slate-300 dark:bg-slate-600"}`} />
              ))}
            </div>
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700 dark:bg-red-900/20 dark:border-red-800 dark:text-red-300">
            ⚠️ {error}
          </div>
        )}

        <button
          type="button"
          onClick={runOptimize}
          disabled={loading}
          className="mt-6 w-full rounded-xl bg-accent-600 px-4 py-4 text-base font-bold text-white shadow-md hover:bg-accent-700 disabled:opacity-50 disabled:cursor-not-allowed transition dark:bg-accent-500 dark:hover:bg-accent-600"
        >
          {loading ? "Optimizing…" : "✨ Optimize My Resume with AI"}
        </button>
        <p className="mt-2 text-center text-xs text-slate-400">This usually takes 15–30 seconds</p>
      </div>
    </main>
  );
}
