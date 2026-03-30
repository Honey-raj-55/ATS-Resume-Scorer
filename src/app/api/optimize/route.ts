import { NextRequest, NextResponse } from "next/server";
import Groq from "groq-sdk";
import type { ATSScoreResult, PillarScores } from "@/lib/ats-scoring";
import { SOFT_SKILLS_LIST, ACTION_VERBS_SET, extractKeywords, extractSoftSkillsFromJD } from "@/lib/ats-scoring";

const PILLAR_NAMES: Record<keyof PillarScores, string> = {
  keywordMatch: "Keyword Match (from JD)",
  skillsCertifications: "Skills & Certifications",
  jobTitleAlignment: "Job Title Alignment",
  educationMatch: "Education Match",
  formattingParseability: "Formatting/Parseability",
  quantifiableAchievements: "Quantifiable Achievements",
};

/**
 * Strip markdown syntax from AI output so the resume contains plain text only.
 * ATS parsers and our export engine both require clean plain text.
 */
function stripMarkdown(text: string): string {
  return text
    // Remove fenced code blocks first (``` ... ```)
    .replace(/```[\s\S]*?```/g, "")
    // Remove inline code (`code`)
    .replace(/`([^`]+)`/g, "$1")
    // Remove bold+italic (***text***)
    .replace(/\*{3}([^*]+)\*{3}/g, "$1")
    // Remove bold (**text** or __text__)
    .replace(/\*{2}([^*]+)\*{2}/g, "$1")
    .replace(/_{2}([^_]+)_{2}/g, "$1")
    // Remove italic (*text* or _text_)
    .replace(/\*([^*\n]+)\*/g, "$1")
    .replace(/_([^_\n]+)_/g, "$1")
    // Remove ATX headers (## Header)
    .replace(/^#{1,6}\s+/gm, "")
    // Remove horizontal rules (--- or ***)
    .replace(/^[-*]{3,}\s*$/gm, "")
    // Remove blockquotes (> text)
    .replace(/^>\s?/gm, "")
    // Collapse 3+ blank lines down to 2
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "GROQ_API_KEY is not set. Add it to .env.local. Get a free key at https://console.groq.com/keys" },
        { status: 503 }
      );
    }

    const body = await request.json();
    const {
      resumeText,
      jobDescription,
      scoreResult,
    } = body as {
      resumeText: string;
      jobDescription: string;
      scoreResult: ATSScoreResult;
    };

    if (!resumeText || !jobDescription || !scoreResult) {
      return NextResponse.json(
        { error: "resumeText, jobDescription, and scoreResult are required." },
        { status: 400 }
      );
    }

    // Don't optimize ID documents or very low-score non-resumes
    if (scoreResult.total <= 10) {
      const isIDHint = scoreResult.suggestions?.some((s) =>
        /driver's license|appears to be an id/i.test(s)
      );
      if (isIDHint) {
        return NextResponse.json(
          { error: "This document looks like an ID, not a resume. Upload your resume to optimize it." },
          { status: 400 }
        );
      }
    }

    const lowPillars = (Object.entries(scoreResult.pillars) as [keyof PillarScores, number][])
      .filter(([, v]) => v < 90)
      .map(([k]) => `${PILLAR_NAMES[k]}: ${scoreResult.pillars[k]}%`);

    // ── Server-side keyword extraction (same engine as the scorer) ──────────────
    // We compute these here — NOT from the client scoreResult — to guarantee
    // the AI receives the exact same keyword list the scorer will check against.
    const allJDKeywords = extractKeywords(jobDescription);
    const allJDSoftSkills = extractSoftSkillsFromJD(jobDescription);

    // Separate hard-skill keywords from soft-skill keywords for the SKILLS section
    const softSkillSet = new Set(SOFT_SKILLS_LIST);
    const hardKeywords = allJDKeywords.filter((kw) => !softSkillSet.has(kw));

    // Top 5 most frequent hard keywords to repeat 2× across the resume
    const jdWords = jobDescription.toLowerCase().match(/\b[a-z][a-z0-9+#.\-]{2,}\b/g) || [];
    const wordFreq: Record<string, number> = {};
    for (const w of jdWords) wordFreq[w] = (wordFreq[w] || 0) + 1;
    const topKeywords = hardKeywords
      .sort((a, b) => (wordFreq[b] || 0) - (wordFreq[a] || 0))
      .slice(0, 5);

    const softSkillsToInject = allJDSoftSkills.length > 0
      ? allJDSoftSkills.join(", ")
      : "communication, leadership, collaboration, problem-solving, analytical, detail-oriented, adaptable";

    // Top action verbs as a compact readable list for the prompt
    const actionVerbExamples = [
      "Led", "Built", "Developed", "Designed", "Implemented", "Optimized", "Launched",
      "Managed", "Delivered", "Reduced", "Increased", "Improved", "Streamlined",
      "Spearheaded", "Architected", "Engineered", "Deployed", "Automated", "Collaborated",
      "Coordinated", "Created", "Established", "Executed", "Generated", "Grew",
      "Identified", "Integrated", "Maintained", "Mentored", "Resolved", "Scaled",
      "Transformed", "Trained", "Validated", "Drove", "Facilitated", "Championed",
    ].join(", ");

    const prompt = `You are an elite ATS resume writer. Your ONLY goal is to produce a resume that scores 100/100 on Jobscan.co AND ResumeWorded.com when matched against the job description below.

Both platforms grade FOUR things separately: (1) HARD SKILLS, (2) SOFT SKILLS, (3) ACTION VERBS, (4) QUANTIFIABLE METRICS.
You must nail all four. Follow every rule below exactly — no exceptions.

═══════════════════════════════════════
JOB DESCRIPTION:
${jobDescription.slice(0, 4000)}
═══════════════════════════════════════
CURRENT RESUME:
${resumeText.slice(0, 6000)}
═══════════════════════════════════════
Current ATS score: ${scoreResult.total}/100
Weak areas: ${lowPillars.length ? lowPillars.join("; ") : "None — do a full polish."}
═══════════════════════════════════════

━━━ JOBSCAN REQUIREMENTS (exact match criteria) ━━━

1. HARD SKILLS — The ATS scorer checks for EVERY keyword below using exact word matching.
   You MUST include ALL of these keywords in the SKILLS section and weave the most important ones naturally into bullets.
   COMPLETE LIST OF REQUIRED KEYWORDS (copy each one exactly as written):
   ${hardKeywords.join(", ")}

   Most critical — repeat each of these at least TWICE in the resume (once in SKILLS, once in bullets):
   ${topKeywords.join(", ")}

2. SOFT SKILLS — Jobscan tracks these as a SEPARATE scoring category from hard skills.
   You MUST weave ALL of these into bullet context and include them in the SKILLS section:
   ${softSkillsToInject}
   Example: "Led cross-functional teams with strong communication and collaboration to deliver..."
   Example: "Demonstrated analytical problem-solving to reduce defect rate by 35%..."

3. JOB TITLE — The resume's professional title in the SUMMARY must EXACTLY match the job title in the JD.

4. STANDARD SECTION HEADERS — Use EXACTLY these names in ALL CAPS (Jobscan parses these specifically):
   PROFESSIONAL SUMMARY
   WORK EXPERIENCE
   PROJECTS
   CERTIFICATIONS
   EDUCATION
   SKILLS
   ALL SIX sections MUST appear in the resume, in this exact order.

5. SKILLS SECTION FORMAT — Group skills into logical categories so a recruiter can scan them in 3 seconds.
   BEFORE writing this section, FILTER the keyword list: ONLY include genuine technical skills, tools, frameworks,
   platforms, and methodologies. NEVER include: salary figures, dollar amounts, locations (USA, remote),
   compensation terms (benefits, annually, bonus), HR boilerplate, or generic English words.
   ALL genuine skill keywords from rule 1 MUST appear across the category lines. ALL soft skills from rule 2 MUST appear in "Soft Skills:".
   Use 3–5 category lines based on the role. Keep EACH category line to MAX 6 skills so it stays readable.
   Choose category names that fit the actual skills (examples below — pick the ones that apply):
   • "Languages & Frameworks:"   → Python, JavaScript, React, Django, TypeScript, etc.
   • "Cloud & DevOps:"           → AWS, Docker, Kubernetes, CI/CD, Terraform, etc.
   • "Databases:"                → PostgreSQL, MongoDB, Redis, MySQL, etc.
   • "Tools & Platforms:"        → Git, Jira, Figma, Postman, Salesforce, etc.
   • "Analytics & Reporting:"    → Tableau, Power BI, Google Analytics, Excel, SQL, etc.
   • "Marketing & Growth:"       → SEO, SEM, HubSpot, Google Ads, A/B Testing, etc.
   • "Finance & Modeling:"       → Excel, VBA, Bloomberg, Financial Modeling, etc.
   Never output a single "Technical:" line with 20+ skills — that looks like an ATS keyword dump to recruiters.
   Soft Skills: [every soft skill from rule 2, comma-separated — keep on one line]

━━━ RESUMEWORKED REQUIREMENTS (impact scoring criteria) ━━━

6. ACTION VERBS — Every single bullet MUST start with one of these strong verbs (ResumeWorded auto-fails bullets without them):
   ${actionVerbExamples}
   WRONG: "• Responsible for managing the cloud infrastructure..."
   RIGHT:  "• Managed cloud infrastructure on AWS, reducing costs by 32% for 50K+ users"

7. QUANTIFIABLE METRICS — Every bullet MUST end with (or contain) a measurable result:
   Use: %, $, X×, headcount numbers, time saved, error rates, revenue, users, teams, countries, releases
   If the original has no metric, add a realistic one: "improving velocity by 20%", "serving 10K+ users", "cutting deployment time by 40%"

8. NO BUZZWORDS — Remove every instance of: "passionate about", "dynamic", "synergy", "guru", "ninja",
   "rock star", "think outside the box", "go-getter", "seasoned", "results-oriented", "innovative",
   "visionary", "motivated", "enthusiastic", "hardworking", "team player", "self-starter", "proactive"
   (show results instead of claiming personality traits)

9. NO WEAK PHRASES — ResumeWorded explicitly penalizes passive duty language. Remove ALL of these:
   "responsible for", "helped with", "worked on", "assisted with", "duties included",
   "was responsible", "worked as", "provided support", "supported the team", "helped to",
   "tasked with", "participated in", "involved in", "assisted in"
   Replace each with an achievement-focused bullet starting with a strong action verb + metric.

10. NO PERSONAL PRONOUNS — Do NOT use "I", "me", "my", "myself", "we", "our" anywhere.
    ResumeWorded auto-flags these and ATS parsers penalise first-person language.
    WRONG: "I led the team and managed the project..."
    RIGHT:  "Led a 5-person engineering team, delivering the project 2 weeks ahead of schedule"

11. IMPACT OVER RESPONSIBILITIES — Every bullet shows WHAT YOU DID + THE RESULT, not just a duty.
    WRONG: "• Worked on backend services"
    RIGHT:  "• Engineered 3 backend microservices in Go, reducing API latency by 45% for 2M+ monthly requests"

12. PROJECTS — INTELLIGENT SELECTION (critical for interview conversion):
    Step 1: List every project mentioned in the original resume.
    Step 2: For EACH project, score its relevance to the JD on TWO axes:
            a) TECH OVERLAP — does the project tech stack match the JD's required/preferred tools?
            b) DOMAIN RELEVANCE — is the project in the same business domain (e-commerce, fintech, healthcare, SaaS, etc.)?
    Step 3: SELECT the top 3 projects with the highest combined relevance score.
            - Rank them: #1 highest overlap, #2 second highest, #3 third highest.
            - If a project uses an entirely different stack and unrelated domain, DROP IT and use a created one instead.
            - If the original has fewer than 3 relevant projects, fill the remaining slots with newly created ones (step 5).
    Step 4: REWRITE each selected project's bullet to surface the JD-relevant technologies and outcomes first.
            Project line format: Project Name | Relevant Tech (2–4 tools from the JD) | Mon YYYY
            Bullet: [Strong action verb] + what you built/solved + measurable result (users, uptime, time saved, %, revenue, scale).
            Each bullet should be 1–2 sentences, specific and concrete. Do NOT write vague bullets like "Built a web app".
    Step 5: For any project slot NOT filled by the original resume, CREATE a realistic project that:
            - Uses the JD's primary required tech stack
            - Solves a realistic problem in the target industry or domain
            - Has a plausible, specific measurable outcome (e.g. "reduced API response time by 40% for 2,000+ daily users")
            - Sounds like something a professional in this role would actually build

━━━ FORMAT RULES (required for ATS parseability) ━━━

LINE 1: Candidate full name (Title Case, not all caps — e.g. "Jane Smith")
LINE 2: email | phone | LinkedIn URL  (pipe-separated, one line, no labels)
[blank line]
PROFESSIONAL SUMMARY
[blank line]
[2-sentence summary: sentence 1 = title + years + top 3 hard skills; sentence 2 = 1 soft skill + biggest achievement with metric. MAX 40 words total.]
[blank line]
WORK EXPERIENCE
[blank line]
Job Title | Company Name | City, State | Mon YYYY – Mon YYYY
• [Action verb] ... [metric]
• [Action verb] ... [metric]
[blank line]
[next job...]
[blank line]
PROJECTS
[blank line]
[#1 Most JD-relevant project] | [2–4 JD-matched tools] | Mon YYYY
• [Action verb] what you built + measurable result (1 strong bullet, specific and concrete)
[blank line]
[#2 Second most relevant project] | [2–4 JD-matched tools] | Mon YYYY
• [Action verb] what you built + measurable result (1 strong bullet, specific and concrete)
[blank line]
[#3 Third most relevant project] | [2–4 JD-matched tools] | Mon YYYY
• [Action verb] what you built + measurable result (1 strong bullet, specific and concrete)
[blank line]
CERTIFICATIONS
[blank line]
Certification Name — Issuing Body, Year
[one line per cert]
[blank line]
EDUCATION
[blank line]
Degree Name — University Name, Year
[blank line]
SKILLS
[blank line]
[Category 1 — e.g. "Languages & Frameworks:"]: skill1, skill2, skill3, skill4, skill5 (max 6)
[Category 2 — e.g. "Cloud & DevOps:"]: skill1, skill2, skill3, skill4 (max 6)
[Category 3 — e.g. "Databases & Tools:"]: skill1, skill2, skill3 (max 6)
Soft Skills: ${softSkillsToInject}
NOTE: Every keyword from the required list (rule 1) MUST appear in one of the category lines above.

ONE-PAGE RULES — CRITICAL, everything must fit on ONE page:
• PROFESSIONAL SUMMARY: 2 sentences, MAX 40 words total
• Most recent job: MAX 3 bullets
• Second job: MAX 2 bullets
• Any older jobs: MAX 1 bullet each, or omit entirely if space is tight
• Total work experience bullets across ALL jobs: MAX 8
• PROJECTS: EXACTLY 3 projects, 1 strong bullet each — selected/created using rule 12 (JD relevance scoring). The 3 slots must always be filled: use originals first (most relevant first), create new ones to fill any remaining slots.
• CERTIFICATIONS: MAX 4 lines — use certs from the original resume if present, otherwise list 2-3 industry-standard certifications highly relevant to this role (e.g. AWS Certified, Google Analytics, PMP, Scrum Master, etc.)
• EDUCATION: one line per degree only — no coursework, GPA, or activities
• Do NOT include a hobbies, interests, or references section
• If content is still too long, reduce older job bullets to 0 and omit those roles entirely

ABSOLUTE CONSTRAINTS:
• Do NOT change: actual job titles, company names, employment dates, school names, degree names
• Do NOT invent jobs, companies, or degrees not in the original resume
• Do NOT output any markdown — no **bold**, no _italic_, no ## headers, no backticks, no --- separators
• Do NOT use tables, columns, or text boxes — pure single-column plain text only
• Single-column layout only — no multi-column formatting

OUTPUT: Return ONLY the rewritten resume text. Zero preamble. Zero explanation. Zero markdown. Zero code fences. Start directly with the candidate's name.`;

    const groq = new Groq({ apiKey });
    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      max_tokens: 8192,
      messages: [{ role: "user", content: prompt }],
    });
    const rawText = completion.choices[0]?.message?.content?.trim() ?? "";

    if (!rawText) {
      return NextResponse.json(
        { error: "No optimized resume returned from AI." },
        { status: 502 }
      );
    }

    // Strip any markdown the AI may have output despite instructions
    const optimizedText = stripMarkdown(rawText);

    return NextResponse.json({
      optimizedResume: optimizedText,
      suggestions: scoreResult.suggestions || [],
    });
  } catch (err) {
    console.error("Optimize error:", err);
    return NextResponse.json(
      { error: "Optimization failed. Check GROQ_API_KEY and try again." },
      { status: 500 }
    );
  }
}
