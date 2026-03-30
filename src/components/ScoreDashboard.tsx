"use client";

import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";
import type { ATSScoreResult } from "@/lib/ats-scoring";

const COLORS = ["#0ea5e9", "#8b5cf6", "#10b981", "#f59e0b", "#ec4899", "#6366f1"];

export function ScoreGauge({ total }: { total: number }) {
  const pct = Math.min(100, Math.max(0, total));
  const hue = Math.round((pct / 100) * 120); // 0 = red, 120 = green
  const color = `hsl(${hue}, 70%, 45%)`;
  return (
    <div className="flex flex-col items-center gap-2">
      <div
        className="relative h-32 w-32 rounded-full border-8 border-slate-200 dark:border-slate-700"
        style={{
          background: `conic-gradient(${color} 0deg ${(pct / 100) * 360}deg, rgb(226 232 240) ${(pct / 100) * 360}deg 360deg)`,
        }}
      >
        <div className="absolute inset-2 flex items-center justify-center rounded-full bg-slate-50 dark:bg-slate-900">
          <span className="text-2xl font-bold" style={{ color }}>
            {total}
          </span>
        </div>
      </div>
      <span className="text-sm font-medium text-slate-600 dark:text-slate-400">/ 100 ATS Score</span>
    </div>
  );
}

export function PillarBars({ breakdown }: { breakdown: ATSScoreResult["breakdown"] }) {
  const data = breakdown.map((d) => ({
    name: d.pillar, // already formatted as "Keyword Match" etc. from the scoring engine
    score: d.score,
    weight: d.weight,
    fill: COLORS[breakdown.indexOf(d) % COLORS.length],
  }));

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 5, right: 20, left: 100, bottom: 5 }}>
          <XAxis type="number" domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
          <YAxis type="category" dataKey="name" width={90} tick={{ fontSize: 11 }} />
          <Tooltip
            formatter={(value: number) => [
              `${value}%`,
              "Score",
            ]}
          />
          <Bar dataKey="score" radius={[0, 4, 4, 0]}>
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.fill} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ScoreDashboard({ result, title = "Score breakdown" }: { result: ATSScoreResult; title?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-800">
      <h3 className="mb-4 text-lg font-semibold text-slate-800 dark:text-slate-200">{title}</h3>
      <div className="flex flex-col items-center gap-8 sm:flex-row sm:items-start sm:justify-between">
        <ScoreGauge total={result.total} />
        <div className="w-full flex-1 sm:max-w-md">
          <PillarBars breakdown={result.breakdown} />
        </div>
      </div>
      {result.missingKeywords?.length ? (
        <div className="mt-4 rounded-lg bg-amber-50 p-3 dark:bg-amber-900/20">
          <p className="text-xs font-medium text-amber-800 dark:text-amber-200">Missing keywords (from JD)</p>
          <p className="mt-1 text-sm text-amber-700 dark:text-amber-300">
            {result.missingKeywords.slice(0, 10).join(", ")}
          </p>
        </div>
      ) : null}
      {result.suggestions?.length ? (
        <ul className="mt-4 list-inside list-disc text-sm text-slate-600 dark:text-slate-400">
          {result.suggestions.map((s, i) => (
            <li key={i}>{s}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
