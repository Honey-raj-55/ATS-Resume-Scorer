import Link from "next/link";

const pillars = [
  { title: "Keyword Match", pct: "40%", desc: "Direct keyword match — every JD term found in the resume", color: "text-sky-600 dark:text-sky-400", bg: "bg-sky-50 dark:bg-sky-900/20", border: "border-sky-200 dark:border-sky-800" },
  { title: "Skills & Certs", pct: "20%", desc: "Technical skills and certifications", color: "text-violet-600 dark:text-violet-400", bg: "bg-violet-50 dark:bg-violet-900/20", border: "border-violet-200 dark:border-violet-800" },
  { title: "Job Title Fit", pct: "15%", desc: "Role-level alignment with JD title", color: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-50 dark:bg-emerald-900/20", border: "border-emerald-200 dark:border-emerald-800" },
  { title: "Education", pct: "10%", desc: "Degree and credential match", color: "text-amber-600 dark:text-amber-400", bg: "bg-amber-50 dark:bg-amber-900/20", border: "border-amber-200 dark:border-amber-800" },
  { title: "Formatting", pct: "10%", desc: "ATS parseability & structure", color: "text-pink-600 dark:text-pink-400", bg: "bg-pink-50 dark:bg-pink-900/20", border: "border-pink-200 dark:border-pink-800" },
  { title: "Quantifiable", pct: "5%", desc: "Numbers, percentages, dollar amounts", color: "text-indigo-600 dark:text-indigo-400", bg: "bg-indigo-50 dark:bg-indigo-900/20", border: "border-indigo-200 dark:border-indigo-800" },
];

const steps = [
  { num: "1", label: "Upload Resume", desc: "Drop a PDF, DOCX, or paste text directly." },
  { num: "2", label: "Paste Job Description", desc: "Copy the full JD from any job board." },
  { num: "3", label: "Get ATS Score", desc: "See your score across 6 weighted pillars instantly." },
  { num: "4", label: "AI Optimization", desc: "Llama 3.3 rewrites your resume to hit every missing keyword." },
  { num: "5", label: "Download", desc: "Export your polished resume as PDF or DOCX." },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-50 via-sky-50 to-indigo-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-800">
      {/* Nav */}
      <nav className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5 sm:px-6">
        <span className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
          🎯 ATS Checker
        </span>
        <Link
          href="/upload"
          className="rounded-lg bg-primary-600 px-4 py-2 text-sm font-semibold text-white shadow hover:bg-primary-700 transition"
        >
          Check My Resume →
        </Link>
      </nav>

      {/* Hero */}
      <section className="mx-auto max-w-5xl px-4 pt-12 pb-16 sm:px-6 text-center">
        <span className="inline-block rounded-full bg-primary-100 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-primary-700 dark:bg-primary-900/40 dark:text-primary-300 mb-4">
          Free · No sign-up required
        </span>
        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
          Beat the <span className="text-primary-600 dark:text-primary-400">ATS</span>.<br />
          Land more interviews.
        </h1>
        <p className="mt-5 text-lg sm:text-xl text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
          Upload your resume, paste any job description, and get an instant ATS score — then let AI optimize it to 100% on Jobscan & ResumeWorded.
        </p>
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link
            href="/upload"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-primary-600 px-8 py-4 text-base font-bold text-white shadow-lg hover:bg-primary-700 transition"
          >
            <span>📄</span> Check My Resume — Free
          </Link>
        </div>
        <p className="mt-4 text-xs text-slate-400 dark:text-slate-500">Supports PDF · DOCX · TXT · Paste text</p>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
        <h2 className="text-center text-2xl font-bold text-slate-800 dark:text-white mb-8">How it works</h2>
        <div className="relative grid gap-4 sm:grid-cols-5">
          {steps.map((s) => (
            <div key={s.num} className="flex flex-col items-center text-center p-4 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-sm">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-600 text-white font-bold text-sm mb-3">{s.num}</div>
              <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm">{s.label}</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Scoring pillars */}
      <section className="mx-auto max-w-5xl px-4 pb-20 sm:px-6">
        <h2 className="text-center text-2xl font-bold text-slate-800 dark:text-white mb-2">What we score</h2>
        <p className="text-center text-sm text-slate-500 dark:text-slate-400 mb-8">Modelled after real ATS platforms — Jobscan, ResumeWorded, Greenhouse & Lever</p>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pillars.map((item) => (
            <div key={item.title} className={`rounded-xl border ${item.border} ${item.bg} p-5 shadow-sm`}>
              <p className={`text-3xl font-extrabold ${item.color}`}>{item.pct}</p>
              <p className="mt-1 font-semibold text-slate-800 dark:text-slate-200">{item.title}</p>
              <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer CTA */}
      <section className="bg-primary-600 dark:bg-primary-700 py-14 text-center">
        <h2 className="text-2xl sm:text-3xl font-bold text-white mb-4">Ready to get past the bots?</h2>
        <Link
          href="/upload"
          className="inline-flex items-center gap-2 rounded-xl bg-white px-8 py-4 text-base font-bold text-primary-700 shadow-lg hover:bg-primary-50 transition"
        >
          <span>🚀</span> Analyze My Resume Now
        </Link>
      </section>
    </main>
  );
}
