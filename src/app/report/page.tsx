"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { useATSStore } from "@/store/ats-store";

function ScoreBadge({ score }: { score: number }) {
  if (score >= 75) return <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">Strong</span>;
  if (score >= 50) return <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">Fair</span>;
  return <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-700 dark:bg-red-900/40 dark:text-red-300">Weak</span>;
}

function GradeRing({ total }: { total: number }) {
  const grade = total >= 80 ? "A" : total >= 65 ? "B" : total >= 50 ? "C" : total >= 35 ? "D" : "F";
  const color = total >= 75 ? "#10b981" : total >= 50 ? "#f59e0b" : "#ef4444";
  const pct = Math.min(100, Math.max(0, total));
  return (
    <div className="flex flex-col items-center">
      <div className="relative h-36 w-36 rounded-full border-8 border-slate-200 dark:border-slate-700"
        style={{ background: `conic-gradient(${color} 0deg ${(pct / 100) * 360}deg, rgb(226 232 240) ${(pct / 100) * 360}deg 360deg)` }}>
        <div className="absolute inset-2 flex flex-col items-center justify-center rounded-full bg-white dark:bg-slate-900">
          <span className="text-3xl font-extrabold" style={{ color }}>{total}</span>
          <span className="text-xs text-slate-500 dark:text-slate-400">/ 100</span>
          <span className="text-lg font-bold" style={{ color }}>{grade}</span>
        </div>
      </div>
      <p className="mt-2 text-sm font-medium text-slate-600 dark:text-slate-400">ATS Score</p>
    </div>
  );
}

export default function ReportPage() {
  const router = useRouter();
  const { scoreResult } = useATSStore();

  if (!scoreResult) {
    return (
      <main className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-slate-600 dark:text-slate-400 mb-4">No score yet. Upload a resume and JD first.</p>
          <Link href="/upload" className="rounded-xl bg-primary-600 px-6 py-3 font-semibold text-white hover:bg-primary-700 transition">
            Go to Upload
          </Link>
        </div>
      </main>
    );
  }

  const pillarsWithLabels = [
    { key: "keywordMatch", label: "Keyword Match", weight: "40%" },
    { key: "skillsCertifications", label: "Skills & Certs", weight: "20%" },
    { key: "jobTitleAlignment", label: "Job Title Fit", weight: "15%" },
    { key: "educationMatch", label: "Education", weight: "10%" },
    { key: "formattingParseability", label: "Formatting", weight: "10%" },
    { key: "quantifiableAchievements", label: "Quantifiable", weight: "5%" },
  ] as const;

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <Link href="/upload" className="text-sm font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400">
          ← Change resume / JD
        </Link>

        <div className="mt-6 flex flex-col sm:flex-row sm:items-center sm:gap-8 gap-4">
          <GradeRing total={scoreResult.total} />
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Your ATS Report</h1>
            <p className="mt-1 text-slate-500 dark:text-slate-400 text-sm max-w-md">
              {scoreResult.total >= 75
                ? "Great score! Your resume is well-aligned with this job. AI optimization can push it even higher."
                : scoreResult.total >= 50
                ? "Decent start. There's meaningful room to improve — try AI optimization to close the gaps."
                : "Your resume needs significant work to pass ATS filters for this role. Let AI optimize it."}
            </p>
            {/* Primary CTA — visible immediately without scrolling */}
            <button
              type="button"
              onClick={() => router.push("/optimize")}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-accent-600 px-6 py-3 font-bold text-white shadow-md hover:bg-accent-700 transition dark:bg-accent-500 dark:hover:bg-accent-600"
            >
              ✨ Optimize with AI →
            </button>
          </div>
        </div>

        {/* Pillar breakdown */}
        <div className="mt-8 rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-700">
            <h2 className="font-semibold text-slate-800 dark:text-slate-200">Score Breakdown</h2>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {pillarsWithLabels.map(({ key, label, weight }) => {
              const score = scoreResult.pillars[key];
              const pct = Math.min(100, score);
              const barColor = pct >= 75 ? "bg-emerald-500" : pct >= 50 ? "bg-amber-500" : "bg-red-500";
              return (
                <div key={key} className="flex items-center gap-4 px-5 py-3">
                  <div className="w-32 shrink-0">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{label}</p>
                    <p className="text-xs text-slate-400">weight {weight}</p>
                  </div>
                  <div className="flex-1 bg-slate-100 dark:bg-slate-700 rounded-full h-3 overflow-hidden">
                    <div className={`h-full rounded-full transition-all duration-700 ${barColor}`} style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex items-center gap-2 w-20 justify-end shrink-0">
                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-200">{score}%</span>
                    <ScoreBadge score={score} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Missing keywords */}
        {scoreResult.missingKeywords?.length > 0 && (
          <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 dark:border-amber-800/40 dark:bg-amber-900/10 p-5">
            <h3 className="font-semibold text-amber-800 dark:text-amber-200 mb-3">⚠️ Missing Keywords ({scoreResult.missingKeywords.length})</h3>
            <p className="text-xs text-amber-600 dark:text-amber-400 mb-3">These terms appear in the job description but not in your resume:</p>
            <div className="flex flex-wrap gap-2">
              {scoreResult.missingKeywords.map((kw) => (
                <span key={kw} className="rounded-full border border-amber-300 bg-white px-3 py-1 text-xs font-medium text-amber-800 dark:border-amber-700 dark:bg-slate-800 dark:text-amber-300">
                  {kw}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Missing soft skills — Jobscan tracks these as a SEPARATE category */}
        {scoreResult.missingSoftSkills?.length > 0 && (
          <div className="mt-6 rounded-xl border border-purple-200 bg-purple-50 dark:border-purple-800/40 dark:bg-purple-900/10 p-5">
            <h3 className="font-semibold text-purple-800 dark:text-purple-200 mb-3">🤝 Missing Soft Skills ({scoreResult.missingSoftSkills.length})</h3>
            <p className="text-xs text-purple-600 dark:text-purple-400 mb-3">Jobscan grades soft skills as a separate category — add these to boost your match rate:</p>
            <div className="flex flex-wrap gap-2">
              {scoreResult.missingSoftSkills.map((skill) => (
                <span key={skill} className="rounded-full border border-purple-300 bg-white px-3 py-1 text-xs font-medium text-purple-800 dark:border-purple-700 dark:bg-slate-800 dark:text-purple-300">
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Suggestions */}
        {scoreResult.suggestions?.length > 0 && (
          <div className="mt-6 rounded-xl border border-sky-200 bg-sky-50 dark:border-sky-800/40 dark:bg-sky-900/10 p-5">
            <h3 className="font-semibold text-sky-800 dark:text-sky-200 mb-3">💡 Improvement Suggestions</h3>
            <ul className="space-y-2">
              {scoreResult.suggestions.map((s, i) => (
                <li key={i} className="flex gap-2 text-sm text-sky-700 dark:text-sky-300">
                  <span className="shrink-0">→</span>
                  <span>{s}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/upload"
            className="inline-flex items-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 transition dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            📤 Upload different resume
          </Link>
        </div>
      </div>
    </main>
  );
}
