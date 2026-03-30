"use client";

import { useState, useCallback, useRef, DragEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useATSStore } from "@/store/ats-store";

const ALL_STEPS = [
  { n: 1, label: "Resume" },
  { n: 2, label: "Job Description" },
  { n: 3, label: "Score" },
  { n: 4, label: "Optimize" },
];

function StepBar({ step }: { step: 1 | 2 }) {
  return (
    <div className="flex items-center gap-1 mb-8 overflow-x-auto">
      {ALL_STEPS.map(({ n, label }) => (
        <div key={n} className="flex items-center gap-1 shrink-0">
          <div className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-colors ${step >= n ? "bg-primary-600 text-white" : "bg-slate-200 text-slate-500 dark:bg-slate-700 dark:text-slate-400"}`}>{n}</div>
          <span className={`text-xs font-medium ${step >= n ? "text-slate-900 dark:text-white" : "text-slate-400 dark:text-slate-500"}`}>{label}</span>
          {n < ALL_STEPS.length && <div className={`h-px w-8 mx-1 ${step > n ? "bg-primary-500" : "bg-slate-200 dark:bg-slate-700"}`} />}
        </div>
      ))}
    </div>
  );
}

export default function UploadPage() {
  const router = useRouter();
  const { setResumeText, setJobDescription, resumeText, jobDescription } = useATSStore();
  const [file, setFile] = useState<File | null>(null);
  const [jd, setJd] = useState(jobDescription);
  const [resume, setResume] = useState(resumeText);
  const [uploading, setUploading] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [parsedFileName, setParsedFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const step: 1 | 2 = resume.trim() ? 2 : 1;

  const parseFileData = useCallback(async (f: File) => {
    setFile(f);
    setError(null);
    setParsing(true);
    try {
      const formData = new FormData();
      formData.set("file", f);
      const res = await fetch("/api/parse-pdf", { method: "POST", body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Parse failed");
      setResume(data.text || "");
      setParsedFileName(f.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to parse file");
    } finally {
      setParsing(false);
    }
  }, []);

  const onFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) parseFileData(f);
  }, [parseFileData]);

  const onDrop = useCallback((e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const f = e.dataTransfer.files?.[0];
    if (f) parseFileData(f);
  }, [parseFileData]);

  const runScore = useCallback(async () => {
    const text = resume.trim();
    const desc = jd.trim();
    if (!text || !desc) {
      setError("Both resume and job description are required.");
      return;
    }
    setResumeText(text);
    setJobDescription(desc);
    setUploading(true);
    setError(null);
    try {
      const res = await fetch("/api/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeText: text, jobDescription: desc }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Scoring failed");
      useATSStore.getState().setScoreResult(data);
      router.push("/report");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Scoring failed");
    } finally {
      setUploading(false);
    }
  }, [resume, jd, setResumeText, setJobDescription, router]);

  return (
    <main className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Link href="/" className="text-sm font-medium text-primary-600 hover:text-primary-700 dark:text-primary-400">
          ← Back to home
        </Link>
        <h1 className="mt-6 text-2xl font-bold text-slate-900 dark:text-white">Check Your ATS Score</h1>
        <p className="mt-1 text-slate-500 dark:text-slate-400 text-sm">Upload your resume and paste a job description to get scored instantly.</p>

        <div className="mt-8 space-y-8">
          <StepBar step={step} />

          {/* Resume drop zone */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Step 1 — Resume <span className="font-normal text-slate-400">(PDF, DOCX, or TXT)</span>
            </label>
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`cursor-pointer rounded-xl border-2 border-dashed p-8 text-center transition
                ${dragOver ? "border-primary-500 bg-primary-50 dark:bg-primary-900/20" : "border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 hover:border-primary-400 hover:bg-slate-50 dark:hover:bg-slate-700/50"}`}
            >
              {parsing ? (
                <div className="flex flex-col items-center gap-2">
                  <div className="h-8 w-8 rounded-full border-2 border-primary-500 border-t-transparent animate-spin" />
                  <p className="text-sm text-slate-500">Parsing {file?.name}…</p>
                </div>
              ) : parsedFileName ? (
                <div className="flex flex-col items-center gap-1">
                  <span className="text-3xl">✅</span>
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">{parsedFileName}</p>
                  <p className="text-xs text-slate-400">Click or drop to replace</p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <span className="text-4xl">📄</span>
                  <p className="font-medium text-slate-700 dark:text-slate-300">Drop your resume here</p>
                  <p className="text-sm text-slate-400">or click to browse · PDF, DOCX, TXT</p>
                </div>
              )}
              <input ref={fileInputRef} type="file" accept=".pdf,.docx,.txt" onChange={onFileChange} className="hidden" />
            </div>
            <div className="mt-3 flex items-center gap-2">
              <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
              <span className="text-xs text-slate-400">or paste text</span>
              <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
            </div>
            <textarea
              value={resume}
              onChange={(e) => { setResume(e.target.value); setParsedFileName(null); }}
              placeholder="Paste your resume text here…"
              rows={6}
              className="mt-3 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
            />
            {resume.trim() && (
              <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">✓ {resume.trim().split(/\s+/).length} words detected</p>
            )}
          </div>

          {/* Job description */}
          <div>
            <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
              Step 2 — Job Description
            </label>
            <textarea
              value={jd}
              onChange={(e) => setJd(e.target.value)}
              placeholder="Paste the full job description here (copy from LinkedIn, Greenhouse, Lever, etc.)…"
              rows={10}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
            />
            {jd.trim() && (
              <p className="mt-1 text-xs text-emerald-600 dark:text-emerald-400">✓ {jd.trim().split(/\s+/).length} words detected</p>
            )}
          </div>

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-4 text-sm text-red-700 dark:bg-red-900/20 dark:border-red-800 dark:text-red-300">
              ⚠️ {error}
            </div>
          )}

          <button
            type="button"
            onClick={runScore}
            disabled={uploading || parsing || !resume.trim() || !jd.trim()}
            className="w-full rounded-xl bg-primary-600 px-4 py-4 text-base font-bold text-white shadow-md transition hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {uploading ? (
              <span className="flex items-center justify-center gap-2">
                <span className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                Analyzing…
              </span>
            ) : "🎯 Get My ATS Score"}
          </button>
        </div>
      </div>
    </main>
  );
}
