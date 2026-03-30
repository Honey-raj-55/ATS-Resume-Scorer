/**
 * ATS Scoring Engine — Greenhouse/Lever-style weighted pillars
 * Pillar weights: Keyword 40%, Skills 20%, Job Title 15%, Education 10%, Formatting 10%, Quantifiable 5%
 */

export const PILLAR_WEIGHTS = {
  keywordMatch: 40,
  skillsCertifications: 20,
  jobTitleAlignment: 15,
  educationMatch: 10,
  formattingParseability: 10,
  quantifiableAchievements: 5,
} as const;

/**
 * Soft skills tracked by Jobscan as a SEPARATE category from hard/technical skills.
 * Jobscan explicitly dings match rate if these are missing from the resume
 * even when all hard skills are present.
 */
export const SOFT_SKILLS_LIST = [
  "communication", "leadership", "teamwork", "collaboration", "problem-solving",
  "problem solving", "analytical", "detail-oriented", "detail oriented", "adaptable",
  "adaptability", "creativity", "creative", "organized", "organization",
  "time management", "multitasking", "critical thinking", "decision-making",
  "decision making", "interpersonal", "presentation", "mentoring", "coaching",
  "negotiation", "conflict resolution", "strategic", "innovation", "initiative",
  "proactive", "results-driven", "customer-focused", "team player",
  "cross-functional", "stakeholder", "fast-paced", "self-motivated",
  "written communication", "verbal communication", "attention to detail",
  "continuous improvement", "process improvement", "relationship building",
];

/**
 * Strong action verbs required by ResumeWorded for high impact scores.
 * Every bullet point must start with one of these verbs.
 */
export const ACTION_VERBS_SET = new Set([
  "led", "built", "developed", "designed", "implemented", "optimized", "launched",
  "managed", "delivered", "reduced", "increased", "improved", "streamlined",
  "spearheaded", "architected", "engineered", "deployed", "automated", "collaborated",
  "coordinated", "created", "established", "executed", "generated", "grew",
  "identified", "integrated", "maintained", "mentored", "migrated", "monitored",
  "negotiated", "oversaw", "partnered", "performed", "planned", "produced", "provided",
  "resolved", "restructured", "reviewed", "scaled", "secured", "standardized",
  "supported", "trained", "transformed", "upgraded", "utilized", "validated",
  "accelerated", "achieved", "administered", "advanced", "analyzed", "approved",
  "assessed", "authored", "championed", "coached", "compiled", "conducted",
  "configured", "consolidated", "constructed", "consulted", "contributed",
  "controlled", "converted", "decreased", "defined", "demonstrated", "directed",
  "documented", "drove", "eliminated", "enabled", "enhanced", "ensured",
  "evaluated", "expanded", "facilitated", "formulated", "founded", "guided",
  "hired", "initiated", "innovated", "introduced", "investigated", "leveraged",
  "maximized", "minimized", "modernized", "motivated", "obtained", "operated",
  "organized", "piloted", "pioneered", "prepared", "presented", "prioritized",
  "programmed", "promoted", "proposed", "published", "rebuilt", "redesigned",
  "reinforced", "reorganized", "represented", "researched", "saved", "shaped",
  "simplified", "supervised", "tested", "tracked", "updated", "wrote",
]);

export type PillarKey = keyof typeof PILLAR_WEIGHTS;

export interface PillarScores {
  keywordMatch: number;
  skillsCertifications: number;
  jobTitleAlignment: number;
  educationMatch: number;
  formattingParseability: number;
  quantifiableAchievements: number;
}

export interface ATSScoreResult {
  total: number;
  pillars: PillarScores;
  breakdown: { pillar: string; score: number; weight: number; max: number }[];
  missingKeywords: string[];
  missingSoftSkills: string[];
  suggestions: string[];
}

/**
 * Tokenize text into lowercased word tokens (letters / digits / hyphen).
 * Used for both JD and resume so matching is always whole-word, not substring.
 */
function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * Comprehensive stop word list: function words + job-posting boilerplate + generic English.
 * Only terms that add NO ATS signal should be here. Real tech terms (aws, api, sql) are NOT here.
 */
const STOP_WORDS = new Set([
  // Articles / determiners
  "the", "and", "for", "with", "this", "that", "from", "into", "onto", "upon",
  "over", "under", "after", "before", "between", "through", "during", "without",
  "within", "along", "across", "behind", "beyond", "near", "like", "since",
  "while", "where", "when", "which", "who", "what", "how", "why", "each",
  "both", "other", "such", "here", "there", "also", "very", "just", "even",
  "still", "only", "more", "most", "some", "much", "many", "these", "those",
  // Pronouns
  "you", "your", "our", "their", "they", "its", "them", "all", "any",
  // Auxiliary verbs (too generic)
  "have", "has", "are", "was", "were", "been", "being", "will", "would",
  "could", "should", "may", "might", "must", "can", "does", "did", "not", "but",
  // Job-posting boilerplate
  "role", "position", "job", "team", "company", "environment", "culture",
  "experience", "responsibilities", "responsibility", "requirements", "requirement",
  "about", "years", "year", "working", "work", "candidate", "strong", "excellent",
  "ability", "including", "preferred", "plus", "knowledge", "passion", "passionate",
  "description", "descriptions", "want", "real", "customer", "customers",
  "innovative", "innovation", "enjoy", "services", "service", "collaborative",
  "worldwide", "global", "today", "tomorrow", "beloved", "impact",
  "problems", "solutions", "opportunities", "world", "brand", "brands",
  "highly", "related", "relevant", "join", "apply", "application", "hire",
  "hiring", "career", "careers", "staff", "member", "members", "people",
  "individual", "individuals", "person", "professionals", "seeking", "looking",
  // Short generic words that carry no ATS weight (NOT tech terms)
  "see", "get", "put", "set", "run", "act", "add", "end", "top", "bit", "lot",
  "per", "via", "etc", "key", "big", "way", "day", "look", "find", "keep",
  "give", "take", "make", "come", "know", "grow", "move", "show", "turn",
  "long", "next", "last", "open", "fast", "hard", "soft", "high", "done",
  "able", "good", "best", "real", "full", "free", "well", "form", "wide",
  "huge", "meet", "plan", "play", "than", "then", "also", "thus", "need",
  "help", "base", "type", "kind", "case", "site", "line", "list", "back",
  "down", "same", "hand", "live", "used", "own", "new", "old", "raw", "due",
  // Compensation & salary boilerplate — never ATS keywords
  "salary", "compensation", "usd", "annually", "annual", "hourly", "bonus",
  "equity", "stock", "options", "benefits", "benefit", "pay", "paid", "wage",
  "wages", "stipend", "allowance", "package", "offer", "competitive", "perks",
  "perk", "vacation", "pto", "insurance", "dental", "vision", "health",
  "medical", "retirement", "401k", "401", "pension", "reimbursement",
  // Location / geography — not skills
  "usa", "remote", "hybrid", "onsite", "office", "location", "city", "state",
  "country", "nationwide", "local", "worldwide", "globally", "region", "area",
  // HR / legal boilerplate — not skills
  "equal", "opportunity", "employer", "diversity", "inclusion", "inclusive",
  "eeo", "eeoc", "affirmative", "action", "discrimination", "applicants",
  "applicant", "employee", "employees", "disability", "veteran", "protected",
  "qualified", "disclose", "criminal", "background", "check", "notice",
]);



/**
 * Whole-word keyword matcher — the #1 fix for false positives.
 *
 * WITHOUT this: "led" matches "enabled","filed","traveled"; "end" matches "backend","frontend".
 * WITH this: "led" only matches the standalone word "led".
 *
 * Extra: keywords 6+ chars also match their inflected forms (develop → developed, machine → machines)
 * so JD terms like "develop" find "developed" in the resume.
 */
export function matchesKeyword(resumeText: string, keyword: string): boolean {
  const kw = keyword.toLowerCase();
  const lowerResume = resumeText.toLowerCase();

  // Multi-word phrases: try exact substring first, then word-level fallback.
  // Fallback handles cases like "Machine Learning" split across a skill line as
  // "Machine Learning, Deep Learning" — both words present but maybe with newline/comma.
  if (kw.includes(" ")) {
    if (lowerResume.includes(kw)) return true;
    // Word-level fallback: if EVERY word in the phrase appears independently, count as matched.
    // Only apply to 2-word phrases to avoid false positives on longer phrases.
    const parts = kw.split(/\s+/);
    if (parts.length === 2 && parts.every((p) => p.length >= 4)) {
      return parts.every((p) => {
        const esc = p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        return new RegExp(`\\b${esc}`, "i").test(resumeText);
      });
    }
    return false;
  }

  // Hyphenated terms: plain includes
  if (kw.includes("-")) {
    return lowerResume.includes(kw);
  }

  // Escape regex special chars (handles c++, node.js, c#, etc.)
  const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  try {
    // 1) Exact whole-word match
    if (new RegExp(`\\b${escaped}\\b`, "i").test(resumeText)) return true;

    // 2) For longer keywords (6+ chars), also allow prefix/inflection match
    //    "develop" → finds "developed", "developer", "developing"
    //    "manage"  → finds "managed", "management", "managing"
    if (keyword.length >= 6) {
      return new RegExp(`\\b${escaped}`, "i").test(resumeText);
    }

    return false;
  } catch {
    // Fallback for any malformed pattern
    return lowerResume.includes(kw);
  }
}

/**
 * Curated list of real multi-word compound phrases that ATS systems track as single units.
 * Adjacent tech-term pairs like "python django" or "docker kubernetes" are intentionally
 * excluded — those are individual skills that happen to appear near each other in JD text,
 * not compound phrases. Only include entries where the two-word combination has a meaning
 * distinct from its individual words.
 */
const KNOWN_COMPOUND_PHRASES = new Set([
  // AI / ML
  "machine learning", "deep learning", "natural language processing", "computer vision",
  "reinforcement learning", "generative ai", "large language", "neural network",
  "data science", "data engineering", "data analysis", "data modeling", "data pipeline",
  "feature engineering", "model training", "statistical analysis", "predictive analytics",
  // Software engineering
  "full stack", "software engineering", "software development", "software architecture",
  "system design", "distributed systems", "microservices architecture", "restful api",
  "object oriented", "test driven", "agile methodology", "version control", "code review",
  "technical debt", "design patterns", "event driven", "domain driven",
  // Cloud / DevOps
  "cloud computing", "cloud infrastructure", "site reliability", "infrastructure code",
  "continuous integration", "continuous deployment", "continuous delivery",
  // Business / Management
  "project management", "product management", "program management", "stakeholder management",
  "cross functional", "design thinking", "user experience", "user research",
  "business intelligence", "data visualization", "business analysis",
  // Marketing / Growth
  "digital marketing", "content marketing", "social media", "growth hacking",
  "search engine", "pay per", "a/b testing", "conversion rate",
  // Finance
  "financial modeling", "financial analysis", "risk management", "portfolio management",
  // General technical
  "real time", "open source", "high performance", "scalable architecture",
  "security compliance", "quality assurance", "process improvement",
]);

/**
 * Extract bigrams (two-word phrases) from a token list.
 * ONLY emits bigrams that are in the KNOWN_COMPOUND_PHRASES whitelist OR appear
 * 2+ times in the original JD text (indicating the JD treats them as a key phrase).
 * This prevents noise bigrams like "python django" or "senior engineer" from
 * inflating the keyword count and deflating the match score.
 */
function extractBigrams(tokens: string[], originalText: string): string[] {
  const textLower = originalText.toLowerCase();
  const bigrams: string[] = [];
  for (let i = 0; i < tokens.length - 1; i++) {
    const t1 = tokens[i];
    const t2 = tokens[i + 1];
    if (t1.length >= 4 && t2.length >= 4 && !STOP_WORDS.has(t1) && !STOP_WORDS.has(t2)) {
      const phrase = `${t1} ${t2}`;
      // Only include if it's a known compound phrase OR appears 2+ times in the JD
      const isKnown = KNOWN_COMPOUND_PHRASES.has(phrase);
      const occurrences = isKnown ? 2 : (textLower.match(new RegExp(`\\b${phrase}\\b`, "g")) || []).length;
      if (isKnown || occurrences >= 2) {
        bigrams.push(phrase);
      }
    }
  }
  return bigrams;
}

/**
 * For real JDs (especially FAANG-style), the most ATS-relevant content lives
 * under sections like "Key job responsibilities", "Basic Qualifications",
 * and "Preferred Qualifications". Marketing copy in the description header
 * is much less important. This helper narrows the JD to those sections when present.
 */
function extractRelevantJDText(text: string): string {
  const lower = text.toLowerCase();
  // Broad set of section markers used across all JD styles (FAANG, startups, corporate, etc.)
  const markers = [
    "key job responsibilities",
    "basic qualifications",
    "preferred qualifications",
    "requirements",
    "qualifications",
    "what you'll do",
    "what you will do",
    "responsibilities",
    "what we're looking for",
    "what we are looking for",
    "minimum qualifications",
    "required qualifications",
    "you will",
    "you should have",
    "must have",
  ];
  const indices = markers
    .map((m) => lower.indexOf(m))
    .filter((i) => i >= 0)
    .sort((a, b) => a - b);

  if (!indices.length) return text;
  const start = indices[0];
  return text.slice(start);
}

/**
 * Extract significant keywords from the job description (deduplicated list).
 *
 * minLength=4: filters out most generic short words while keeping real tech terms.
 * Important 3-letter tech terms (aws, sql, api, css, git, php, etc.) are whitelisted
 * so they are always captured regardless of the length filter.
 *
 * Also extracts bigrams so that "machine learning", "full stack", "project management"
 * are tracked as single units — matching Jobscan's phrase-aware keyword extraction.
 */
const IMPORTANT_3_LETTER_TECH = new Set([
  "aws", "sql", "api", "css", "git", "php", "ios", "c++", "c#",
  "ai", "ml", "ui", "ux", "ci", "cd", "etl", "iot", "sdk", "ide",
  "orm", "tcp", "rpc", "nlp", "ocr", "crm", "erp", "kpi", "seo",
  "mvp", "oop", "cli", "dns", "ssm", "ec2", "rds", "gcp", "vpc",
  "jwt", "xml", "csv", "pdf",
]);

export function extractKeywords(text: string): string[] {
  const focused = extractRelevantJDText(text);
  const tokens = tokenize(focused);

  // Single words: 4+ chars OR whitelisted 3-letter tech term, not a stop word, not a bare number
  const singleWords = tokens.filter(
    (w) =>
      !STOP_WORDS.has(w) &&
      (w.length >= 4 || IMPORTANT_3_LETTER_TECH.has(w)) &&
      !/^[0-9,.$%]+$/.test(w)   // drop pure numbers / currency figures (110, 000, $160, etc.)
  );

  // Bigrams: capture multi-word phrases like "machine learning", "project management"
  const bigrams = extractBigrams(tokens, focused);

  // Deduplicate
  return Array.from(new Set([...singleWords, ...bigrams]));
}

/**
 * Extract soft skills that are mentioned in the job description.
 * Jobscan tracks these as a separate category from hard/technical skills.
 */
export function extractSoftSkillsFromJD(jd: string): string[] {
  const jdLower = jd.toLowerCase();
  return SOFT_SKILLS_LIST.filter((skill) => jdLower.includes(skill));
}

/**
 * Weak phrases that ResumeWorded explicitly penalizes.
 * These indicate duties, not achievements.
 */
const WEAK_PHRASES = [
  "responsible for", "helped with", "worked on", "assisted with",
  "duties included", "duties include", "was responsible", "worked as",
  "provided support", "supported the team", "helped to", "tasked with",
  "participated in", "involved in", "assisted in",
];

/**
 * Buzzwords Jobscan and ResumeWorded flag as meaningless fluff in bullet points.
 * NOTE: "detail-oriented", "results-driven", "team player", "proactive" are intentionally
 * REMOVED here because they also appear in SOFT_SKILLS_LIST — the AI correctly injects
 * them into the Soft Skills line. Penalising that line would be double-jeopardy.
 */
const BUZZWORDS = [
  "passionate", "dynamic", "synergy", "go-getter", "thought leader",
  "hardworking", "self-starter", "motivated", "enthusiastic",
  "visionary", "guru", "ninja", "rockstar", "wizard",
];

/**
 * Compute the % of experience lines that start with a strong action verb.
 * ResumeWorded requires all bullets to start with strong action verbs.
 * Handles bullet chars (•, –, -, *, ·, ○) AND plain indented lines from PDF-parsed text.
 */
function actionVerbDensity(resume: string): number {
  const lines = resume.split("\n");

  // Try structured bullets first (PDF preserves these sometimes)
  const bulletLines = lines.filter((l) => /^[•\-\*–·○]\s/.test(l.trim()));

  // Fallback: look at all non-header, non-blank content lines with 5+ words
  // (PDF-parsed resumes often lose bullet chars but keep the text)
  const candidateLines = bulletLines.length >= 3
    ? bulletLines
    : lines.filter((l) => {
        const t = l.trim();
        return (
          t.length > 20 &&
          t.split(/\s+/).length >= 5 &&
          !/^[A-Z][A-Z\s&\/\-]{2,}$/.test(t) && // skip ALL-CAPS section headers
          !/^\d{4}/.test(t) &&                    // skip date-only lines
          !/@/.test(t)                             // skip contact lines
        );
      });

  if (!candidateLines.length) return 50; // neutral — not enough data

  const withVerb = candidateLines.filter((line) => {
    const text = line.trim().replace(/^[•\-\*–·○]\s+/, "").toLowerCase();
    const firstWord = text.split(/\s+/)[0];
    return ACTION_VERBS_SET.has(firstWord);
  });

  return Math.round((withVerb.length / candidateLines.length) * 100);
}



/**
 * Direct keyword presence score — the same method used by Jobscan, Greenhouse, and Lever.
 *
 * Key fix: uses whole-word matching (matchesKeyword) instead of substring .includes().
 * This eliminates false positives like "led" matching "enabled", "end" matching "backend".
 *
 * Before optimization: typically 35–55% (only keywords genuinely present in resume)
 * After AI optimization: typically 85–100% (AI injects all missing JD keywords explicitly)
 */
function computeDirectKeywordScore(resumeText: string, jobDescription: string): number {
  const jdKeywords = extractKeywords(jobDescription);
  if (!jdKeywords.length) return 50;

  let matched = 0;
  for (const kw of jdKeywords) {
    if (matchesKeyword(resumeText, kw)) matched++;
  }

  const ratio = matched / jdKeywords.length;
  // No artificial floor — let the score reflect reality
  return Math.round(ratio * 100);
}

function detectSkills(resume: string, jd = ""): number {
  // 25 pts: dedicated skills section present
  const hasSection = /\b(skills|certifications|technical skills|core competencies|proficiencies|expertise)\b/i.test(resume);
  let score = hasSection ? 25 : 8;

  // 45 pts: hard skills — what % of JD keywords appear in the resume using WHOLE-WORD matching
  if (jd) {
    const jdKeywords = extractKeywords(jd);
    if (jdKeywords.length) {
      const matched = jdKeywords.filter((kw) => matchesKeyword(resume, kw)).length;
      score += Math.round((matched / jdKeywords.length) * 45);
    }
  }

  // 30 pts: soft skills — Jobscan ONLY scores soft skills that appear in the JD.
  // Scoring against the full 32-skill list inflates the baseline; this is the correct behaviour.
  const softSkillsInJD = jd ? extractSoftSkillsFromJD(jd) : [];
  if (softSkillsInJD.length > 0) {
    const resumeLower = resume.toLowerCase();
    const softMatched = softSkillsInJD.filter((skill) => resumeLower.includes(skill)).length;
    // If resume has all JD soft skills = full 30 pts
    const softRatio = Math.min(softMatched / softSkillsInJD.length, 1);
    score += Math.round(softRatio * 30);
  } else {
    // No soft skills required by JD → full credit (not penalized for something not asked)
    score += 15;
  }

  return Math.min(100, score);
}

function jobTitleAlignment(resume: string, jd: string): number {
  const resumeLower = resume.toLowerCase();

  // Try explicit label first (e.g. "Job Title: Senior Engineer")
  const explicitMatch = jd.match(/(?:title|position|role|job title)\s*:?\s*([^\n|,]{5,60})/i);

  // Fall back to first line — but strip everything after the first pipe, dollar sign, or em-dash
  // so "Senior DevOps Engineer | $110K–$160K | Remote | Austin, TX" → "Senior DevOps Engineer"
  const firstLine = (jd.match(/^([^\n]{5,200})/) ?? [])[1] ?? "";
  const cleanedFirstLine = firstLine
    .split(/[|]|\s+[-–—]\s+(?=[A-Z$\d])/)[0]   // stop at | or " — CAPS/$" separator
    .replace(/\$[\d,kKmMbB.]+[\s\-–—]*[\d,kKmMbB.]*/g, "")  // remove $110K-$160K
    .replace(/\b(remote|hybrid|onsite|full.?time|part.?time|contract|temporary|permanent|freelance)\b/gi, "")
    .replace(/\b[A-Z]{2}\b/g, "")   // remove state abbreviations (TX, NY, CA…)
    .trim();

  const rawJdTitle = (explicitMatch?.[1] ?? cleanedFirstLine ?? "").toLowerCase();
  if (!rawJdTitle.trim()) return 70;

  // Only keep alphabetic words 4+ chars, excluding generic stop words
  const titleStop = new Set([
    "the", "and", "for", "with", "a", "an", "in", "of", "to", "is", "are",
    "we", "our", "you", "this", "that", "will", "have", "from", "about",
  ]);
  const jdWords = rawJdTitle
    .split(/\s+/)
    .map((w) => w.replace(/[^a-z]/g, ""))     // strip punctuation / digits
    .filter((w) => w.length >= 4 && !titleStop.has(w));

  if (!jdWords.length) return 70;

  const matchCount = jdWords.filter((w) => resumeLower.includes(w)).length;
  const ratio = matchCount / jdWords.length;
  return Math.round(30 + ratio * 70);
}

function educationMatch(resume: string, jd: string): number {
  const hasDegree = /\b(bachelor|b\.?s\.?|b\.?a\.?|master|m\.?s\.?|m\.?a\.?|ph\.?d\.?|associate|degree)\b/i.test(resume);
  const jdAsksDegree = /\b(bachelor|degree|master|ph\.?d\.?|education)\b/i.test(jd);
  if (!jdAsksDegree) return 100; // JD doesn't require a degree → no penalty
  return hasDegree ? 100 : 40;  // Degree present = full credit (was artificially capped at 95)
}

function formattingScore(resume: string): number {
  let score = 0;

  // Contact info — email (10 pts) + phone (10 pts)
  if (/@[\w.-]+\.\w+/.test(resume)) score += 10;
  if (/\b\d{3}[-.\s]\d{3}[-.\s]\d{4}\b|\(\d{3}\)\s*\d{3}[-.\s]\d{4}/.test(resume)) score += 10;

  // Date ranges (employment timeline) — 15 pts
  if (/\d{4}\s*[-–—]\s*(?:present|current|\d{4})/i.test(resume)) score += 15;

  // Sufficient length — 10 pts (PDF-parsed text may have fewer \n, check word count instead)
  const wordCount = resume.split(/\s+/).filter(Boolean).length;
  if (wordCount >= 200) score += 10;

  // No emojis or fancy unicode (ATS-parseable) — 5 pts
  if (!/[\u2600-\u27BF]/.test(resume)) score += 5;

  // Bullet points — 15 pts
  // Accept •, -, *, –, · OR lines that look like bullet content (PDF may strip chars)
  if (/^[•\-\*–·]\s/m.test(resume)) {
    score += 15;
  } else if (wordCount >= 200) {
    // PDF-parsed: give partial credit if word count suggests real content
    score += 8;
  }

  // ALL CAPS section headers — 15 pts (Jobscan expects WORK EXPERIENCE, SKILLS, EDUCATION)
  if (/^[A-Z][A-Z\s&\/\-]{2,}$/m.test(resume)) score += 15;

  // Standard ATS section keywords — up to 20 pts (5 pts each, max 4)
  const sections = ["summary", "experience", "skills", "education", "certifications", "projects"];
  const sectionCount = sections.filter((s) => new RegExp(`\\b${s}\\b`, "i").test(resume)).length;
  score += Math.min(4, sectionCount) * 5;

  // No personal pronouns (ResumeWorded requirement) — 5 pts
  if (!/\b(I|me|my|myself|we|our)\b/.test(resume)) score += 5;

  return Math.min(100, Math.round(score));
}

function quantifiableScore(resume: string): number {
  // 50 pts: quantifiable metrics (%, $, numbers) — ResumeWorded "Impact" category
  const metrics = resume.match(
    /\d+%|\$[\d,]+|\b\d+[kKmMbB]\b|\b\d{1,4}\s*\+?\s*(?:years?|people|clients|projects|customers|users|teams?|members?|products?|releases?|bugs?|tickets?|countries|markets?|weeks?|months?|hours?)|\b(?:zero|one|two|three|four|five|six|seven|eight|nine|ten)\b.*?%|\b\d+\s*(?:x|times)\b/gi
  );
  const metricCount = metrics ? metrics.length : 0;
  // 5 metrics = full 50 pts (AI resume with every bullet having a metric easily hits this)
  const metricScore = Math.min(50, metricCount * 10);

  // 35 pts: action verb density — full credit at 80%+ (not 100%) to account for PDF parsing edge cases
  const verbPct = actionVerbDensity(resume);
  const verbScore = Math.round(Math.min(verbPct / 80, 1) * 35);

  // 15 pts: no weak phrases or buzzwords — ResumeWorded penalises these
  const { weakCount, buzzCount } = weakPhraseScore(resume);
  const penaltyItems = weakCount + buzzCount;
  const phraseScore = Math.max(0, 15 - penaltyItems * 3);

  return Math.min(100, metricScore + verbScore + phraseScore);
}

/**
 * Detect ID documents (driver's license, state ID, passport, etc.).
 * These should always score near zero against any job description.
 */
function looksLikeIDDocument(text: string): boolean {
  const lower = text.toLowerCase();
  const idIndicators = [
    "driver",
    "driver's license",
    "driver license",
    "identification",
    "department of public safety",
    "department of motor",
    "dmv",
    " dps ",
    "expires",
    "expiration",
    "date of birth",
    "dob",
    "restrictions",
    "endorsements",
    "class a",
    "class b",
    "class c",
    "state of texas",
    "state of ",
    "license number",
    "organ donor",
  ];
  const matches = idIndicators.filter((phrase) => lower.includes(phrase));
  return matches.length >= 2;
}

/**
 * Does this text look like a real resume (Experience / Education / Skills sections)?
 * Uses word-boundary regex so it works with PDF-parsed text where \n may be lost.
 */
function looksLikeResume(text: string): boolean {
  const lower = text.toLowerCase();
  const words = text.split(/\s+/).length;

  // Use regex with word boundaries — reliable even when PDF strips newlines
  const sectionPatterns = [
    /work experience/,
    /professional experience/,
    /\bexperience\b/,
    /\beducation\b/,
    /\bprojects\b/,
    /technical skills/,
    /\bskills\b/,
    /\bsummary\b/,
    /\bcertifications?\b/,
    /\bqualifications?\b/,
  ];
  const hasHeading = sectionPatterns.some((re) => re.test(lower));

  return hasHeading && words >= 80;
}

/**
 * Count weak phrases (ResumeWorded penalty) and buzzwords (Jobscan penalty).
 * Returns a 0–100 penalty-adjusted score where 100 = none found, 0 = many found.
 */
function weakPhraseScore(resume: string): { weakCount: number; buzzCount: number } {
  const lower = resume.toLowerCase();
  const weakCount = WEAK_PHRASES.filter((p) => lower.includes(p)).length;
  const buzzCount = BUZZWORDS.filter((b) => lower.includes(b)).length;
  return { weakCount, buzzCount };
}

export function computeATSScore(resumeText: string, jobDescription: string): ATSScoreResult {
  const resume = resumeText.trim();
  const jd = jobDescription.trim();

  // ID documents (driver's license, passport, etc.) always score 0–5
  if (looksLikeIDDocument(resume)) {
    const zeroPillars: PillarScores = {
      keywordMatch: 0,
      skillsCertifications: 0,
      jobTitleAlignment: 0,
      educationMatch: 0,
      formattingParseability: 0,
      quantifiableAchievements: 0,
    };
    const breakdown = (Object.keys(PILLAR_WEIGHTS) as PillarKey[]).map((key) => ({
      pillar: key.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase()),
      score: 0,
      weight: PILLAR_WEIGHTS[key],
      max: 100,
    }));
    return {
      total: 3,
      pillars: zeroPillars,
      breakdown,
      missingKeywords: [],
      missingSoftSkills: [],
      suggestions: ["This document appears to be an ID (e.g. driver's license), not a resume. Upload your resume to get an ATS score."],
    };
  }

  const resumeLooksValid = looksLikeResume(resume);
  const jdKeywords = extractKeywords(jd);
  const keywordScore = computeDirectKeywordScore(resume, jd);
  // Use whole-word matchesKeyword — same logic as computeDirectKeywordScore for consistency
  const missingKeywords = jdKeywords.filter((kw) => !matchesKeyword(resume, kw));

  // Soft skills: which ones appear in the JD but are missing from the resume?
  const softSkillsInJD = extractSoftSkillsFromJD(jd);
  const resumeLower = resume.toLowerCase();
  const missingSoftSkills = softSkillsInJD.filter((skill) => !resumeLower.includes(skill));

  const pillars: PillarScores = {
    keywordMatch: Math.round(keywordScore),
    skillsCertifications: Math.round(detectSkills(resume, jd)),
    jobTitleAlignment: Math.round(jobTitleAlignment(resume, jd)),
    educationMatch: Math.round(educationMatch(resume, jd)),
    formattingParseability: Math.round(formattingScore(resume)),
    quantifiableAchievements: Math.round(quantifiableScore(resume)),
  };

  const breakdown = (Object.keys(PILLAR_WEIGHTS) as PillarKey[]).map((key) => ({
    pillar: key.replace(/([A-Z])/g, " $1").replace(/^./, (s) => s.toUpperCase()),
    score: pillars[key],
    weight: PILLAR_WEIGHTS[key],
    max: 100,
  }));

  const total = (Object.keys(pillars) as PillarKey[]).reduce(
    (sum, key) => sum + (pillars[key] / 100) * PILLAR_WEIGHTS[key],
    0
  );

  // Relevance gate: if the text doesn't look like a resume *and* has very low
  // JD keyword overlap, clamp the score so IDs / random docs show ~0–8.
  let gatedTotal = total;
  if (!resumeLooksValid && pillars.keywordMatch < 25) {
    gatedTotal = Math.min(total, 8);
  }

  const { weakCount, buzzCount } = weakPhraseScore(resume);

  const suggestions: string[] = [];
  if (pillars.keywordMatch < 70 && missingKeywords.length) {
    suggestions.push(`Add these keywords from the job description: ${missingKeywords.slice(0, 5).join(", ")}.`);
  }
  if (missingSoftSkills.length) {
    suggestions.push(`Add these soft skills (Jobscan tracks them separately): ${missingSoftSkills.slice(0, 5).join(", ")}.`);
  }
  if (pillars.skillsCertifications < 60) {
    suggestions.push("Add a dedicated Skills or Certifications section with all relevant technical terms.");
  }
  if (pillars.quantifiableAchievements < 50) {
    suggestions.push("Start every bullet with a strong action verb (Led, Built, Increased…) and add a quantifiable result (%, $, headcount).");
  }
  if (weakCount > 0) {
    suggestions.push(`Remove weak duty phrases like "responsible for" / "helped with" — ResumeWorded penalizes these. Use achievement-focused language instead.`);
  }
  if (buzzCount > 0) {
    suggestions.push(`Remove buzzwords (${BUZZWORDS.filter((b) => resume.toLowerCase().includes(b)).slice(0, 3).join(", ")}) — Jobscan and ResumeWorded flag these as meaningless fluff.`);
  }
  if (/\b(I|me|my|myself)\b/.test(resume)) {
    suggestions.push("Remove personal pronouns (I, me, my) — ResumeWorded flags these and ATS parsers penalize them.");
  }

  return {
    total: Math.round(gatedTotal),
    pillars,
    breakdown,
    missingKeywords,
    missingSoftSkills,
    suggestions,
  };
}
