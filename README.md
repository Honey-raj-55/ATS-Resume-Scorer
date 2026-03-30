# ATS Resume Optimizer

A Next.js web app that scores your resume against a job description (Greenhouse/Lever-style ATS) and uses Claude to suggest improvements. Export as PDF or DOCX.

## Scoring pillars (weighted)

| Pillar                    | Weight |
|---------------------------|--------|
| Keyword Match (from JD)   | 40%    |
| Skills & Certifications   | 20%    |
| Job Title Alignment       | 15%    |
| Education Match           | 10%    |
| Formatting/Parseability   | 10%    |
| Quantifiable Achievements | 5%     |

## Flow

1. **Landing** → **Upload** (PDF or paste) + paste Job Description → **Score Report**
2. **Optimize** (Claude) → **Download** (PDF or DOCX)

## Setup (local)

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Environment**

   Copy `.env.local.example` to `.env.local` and set your Claude API key:

   ```bash
   cp .env.local.example .env.local
   # Edit .env.local: set ANTHROPIC_API_KEY=sk-ant-...
   ```

3. **Run**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Tech stack

- **Next.js 14** (App Router), TypeScript, Tailwind
- **PDF**: `pdf-parse` (server) for resume upload
- **Scoring**: custom TF-IDF–style keyword match + pillar logic in `src/lib/ats-scoring.ts`
- **AI**: Anthropic Claude via `@anthropic-ai/sdk` for optimization
- **Charts**: Recharts (gauge + bar charts)
- **Export**: jsPDF (PDF), docx + file-saver (DOCX)
- **State**: Zustand

## Project layout

- `src/app/` — Pages: `page.tsx` (landing), `upload/`, `report/`, `optimize/`, `download/`
- `src/app/api/` — `parse-pdf`, `score`, `optimize`
- `src/lib/` — `ats-scoring.ts`, `export-resume.ts`
- `src/components/` — `ScoreDashboard.tsx`
- `src/store/` — `ats-store.ts` (Zustand)

## Optional

- **Google Drive / LinkedIn upload**: not implemented; you can add OAuth and upload APIs as needed.
