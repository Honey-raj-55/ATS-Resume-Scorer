import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: "ATS Resume Checker",
  description: "Score and optimize your resume for 100% match on Jobscan & ResumeWorded. AI-powered keyword injection, soft skills, and one-page export.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const steps = [
    { href: "/upload", label: "Upload" },
    { href: "/report", label: "Score" },
    { href: "/optimize", label: "Optimize" },
    { href: "/download", label: "Download" },
  ];

  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen antialiased font-sans">
        {/* Global top nav */}
        <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/80 backdrop-blur-sm dark:border-slate-700 dark:bg-slate-900/80">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
            <Link href="/" className="text-sm font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-1.5">
              🎯 <span>ATS Checker</span>
            </Link>
            <nav className="flex items-center gap-1">
              {steps.map((s, i) => (
                <span key={s.href} className="flex items-center gap-1">
                  <Link
                    href={s.href}
                    className="rounded-md px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  >
                    {s.label}
                  </Link>
                  {i < steps.length - 1 && (
                    <span className="text-slate-300 dark:text-slate-600 text-xs">›</span>
                  )}
                </span>
              ))}
            </nav>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}
