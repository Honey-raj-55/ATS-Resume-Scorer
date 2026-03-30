"use client";

import { Document, Packer, Paragraph, TextRun, AlignmentType, UnderlineType } from "docx";
import { saveAs } from "file-saver";
import { jsPDF } from "jspdf";

// ─── Markdown stripper ────────────────────────────────────────────────────────

/**
 * Remove any markdown syntax the AI may have output.
 * Called before parsing so all layout logic works on clean plain text.
 */
function stripMarkdown(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*{3}([^*]+)\*{3}/g, "$1")
    .replace(/\*{2}([^*]+)\*{2}/g, "$1")
    .replace(/_{2}([^_]+)_{2}/g, "$1")
    .replace(/\*([^*\n]+)\*/g, "$1")
    .replace(/_([^_\n]+)_/g, "$1")
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^[-*]{3,}\s*$/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// ─── Types ────────────────────────────────────────────────────────────────────

type ParsedLine =
  | { type: "name";    text: string }
  | { type: "contact"; text: string }
  | { type: "section"; text: string }
  | { type: "role";    title: string; right: string }   // "Job Title | Company"  +  "Date"
  | { type: "bullet";  text: string }
  | { type: "body";    text: string }
  | { type: "blank" };

// ─── Parser ───────────────────────────────────────────────────────────────────

/**
 * Detect lines that are a job-entry header in the form:
 *   Job Title | Company Name | City, State | Month YYYY – Month YYYY
 * OR the older two-line format where this line has only the date part.
 * Requires BOTH a pipe/dash separator AND a year/present/current.
 */
function isRoleLine(line: string): boolean {
  const hasSeparator = /\|/.test(line);
  const hasDate = /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{4}|\d{4}\s*[-–—]\s*(\d{4}|present|current)/i.test(line);
  return hasSeparator && hasDate && line.length < 160;
}

/** Parse structured resume text into typed lines for layout */
function parseResumeLines(rawText: string): ParsedLine[] {
  // Always strip markdown before parsing — the AI may output it despite instructions
  const text = stripMarkdown(rawText);
  const rawLines = text.split(/\n/);
  const result: ParsedLine[] = [];
  let headerDone = false;
  let nameFound = false;
  let contactFound = false;

  for (const raw of rawLines) {
    const line = raw.trim();
    if (!line) { result.push({ type: "blank" }); continue; }

    // ALL CAPS line = section header (e.g. WORK EXPERIENCE, SKILLS)
    if (/^[A-Z][A-Z\s\-\/&]{3,}$/.test(line)) {
      headerDone = true;
      result.push({ type: "section", text: line });
      continue;
    }

    // Bullet points
    if (/^[•\-\*]\s/.test(line)) {
      result.push({ type: "bullet", text: line.replace(/^[•\-\*]\s*/, "").trim() });
      continue;
    }

    // Pre-section header area: name first, contact second
    if (!headerDone) {
      if (!nameFound)    { result.push({ type: "name",    text: line }); nameFound = true; continue; }
      if (!contactFound) { result.push({ type: "contact", text: line }); contactFound = true; continue; }
    }

    // Role line — new format: "Job Title | Company | City, State | Month YYYY – Month YYYY"
    // Split on pipe only (not hyphen, to preserve "Mar 2021 - Present")
    if (isRoleLine(line)) {
      const parts = line.split("|").map((p) => p.trim());
      // Find the first segment that contains a month+year or year range — that's the start of the date portion
      const dateIdx = parts.findIndex((p) =>
        /\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{4}|\d{4}\s*[-–—]\s*(\d{4}|present|current)/i.test(p)
      );
      if (dateIdx >= 0) {
        const right = parts.slice(dateIdx).join(" | ");
        const left = parts.slice(0, dateIdx).join(" | ");
        result.push({ type: "role", title: left || line, right });
        continue;
      }
    }

    result.push({ type: "body", text: line });
  }
  return result;
}

// ─── PDF Export ───────────────────────────────────────────────────────────────

// Design tokens — navy/slate palette
const C = {
  name:       [15, 37, 87]    as [number,number,number],  // deep navy
  accent:     [37, 99, 235]   as [number,number,number],  // blue-600
  section:    [15, 37, 87]    as [number,number,number],  // deep navy
  roleTitle:  [17, 24, 39]    as [number,number,number],  // near-black
  roleDate:   [75, 85, 99]    as [number,number,number],  // gray-500
  body:       [31, 41, 55]    as [number,number,number],  // gray-800
  contact:    [100, 116, 139] as [number,number,number],  // slate-500
  rule:       [203, 213, 225] as [number,number,number],  // slate-300
  accentRule: [37, 99, 235]   as [number,number,number],  // blue-600
};

/**
 * Estimate the total height the content will need (in points) at given scale.
 * Used to compute a scale factor so everything fits on one page.
 */
function estimateHeight(items: ParsedLine[], scale: number, contentW: number, doc: jsPDF): number {
  const s = (v: number) => v * scale;
  let h = 0;
  for (const item of items) {
    if (item.type === "blank")   { h += s(3); continue; }   // tighter blank lines
    if (item.type === "name")    { h += s(24); continue; }
    if (item.type === "contact") { h += s(12) + s(6); continue; } // text + rule gap
    if (item.type === "section") { h += s(8) + s(12); continue; } // gap + header + rule
    if (item.type === "role") {
      const titleLines = doc.splitTextToSize(item.title, contentW - s(90)).length;
      h += titleLines * s(12) + s(2);
      continue;
    }
    if (item.type === "bullet") {
      const lines = doc.splitTextToSize(`• ${item.text}`, contentW - s(16)).length;
      h += lines * s(11.5);
      continue;
    }
    // body
    const lines = doc.splitTextToSize(item.text, contentW).length;
    h += lines * s(11.5);
  }
  return h;
}

/** Export resume as a beautiful, ATS-ready, single-page PDF */
export function exportAsPDF(text: string, filename = "resume-optimized.pdf") {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.width;   // 595
  const pageH = doc.internal.pageSize.height;  // 842
  const mL = 42, mR = 42, mT = 38, mB = 36;
  const availH = pageH - mT - mB;
  const baseContentW = pageW - mL - mR;

  const items = parseResumeLines(text);

  // ── Auto-scale: shrink font/spacing proportionally if content overflows ──
  // Floor is 0.60 so resumes with 6 sections (incl. Projects + Certifications) still fit one page.
  let scale = 1.0;
  const rawH = estimateHeight(items, 1.0, baseContentW, doc);
  if (rawH > availH) {
    scale = Math.max(0.60, availH / rawH);
  }

  const s  = (v: number) => v * scale;
  const cW = baseContentW; // content width stays full (margins don't scale)

  // ── Font-size helpers ──
  const FS = {
    name:    s(19),
    contact: s(8.5),
    section: s(9.5),
    role:    s(9.5),
    date:    s(8.5),
    bullet:  s(9),
    body:    s(9),
  };

  let y = mT;

  for (const item of items) {
    // ── Blank line ──
    if (item.type === "blank") { y += s(4); continue; }

    // ── Candidate name ──
    if (item.type === "name") {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(FS.name);
      doc.setTextColor(...C.name);
      const wrapped = doc.splitTextToSize(item.text, cW);
      doc.text(wrapped, pageW / 2, y, { align: "center" });
      y += wrapped.length * s(22) + s(2);
      continue;
    }

    // ── Contact line ──
    if (item.type === "contact") {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(FS.contact);
      doc.setTextColor(...C.contact);
      const wrapped = doc.splitTextToSize(item.text, cW);
      doc.text(wrapped, pageW / 2, y, { align: "center" });
      y += wrapped.length * s(12) + s(4);
      // Thick accent rule under header
      doc.setDrawColor(...C.accentRule);
      doc.setLineWidth(s(1.5));
      doc.line(mL, y, pageW - mR, y);
      y += s(8);
      continue;
    }

    // ── Section header ──
    if (item.type === "section") {
      y += s(10); // breathing room before section
      // Left accent bar
      doc.setFillColor(...C.accent);
      doc.rect(mL, y - s(9), s(3), s(10.5), "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(FS.section);
      doc.setTextColor(...C.section);
      doc.text(item.text, mL + s(7), y);
      // Thin rule under header
      doc.setDrawColor(...C.rule);
      doc.setLineWidth(s(0.5));
      doc.line(mL, y + s(2), pageW - mR, y + s(2));
      y += s(10);
      continue;
    }

    // ── Role / Job-title line ──
    if (item.type === "role") {
      y += s(3);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(FS.role);
      doc.setTextColor(...C.roleTitle);
      const titleW = cW - s(90);
      const titleWrapped = doc.splitTextToSize(item.title, titleW);
      doc.text(titleWrapped, mL, y);
      // Right-aligned date in italic gray
      doc.setFont("helvetica", "italic");
      doc.setFontSize(FS.date);
      doc.setTextColor(...C.roleDate);
      doc.text(item.right, pageW - mR, y, { align: "right" });
      y += titleWrapped.length * s(12) + s(2);
      continue;
    }

    // ── Bullet ──
    if (item.type === "bullet") {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(FS.bullet);
      doc.setTextColor(...C.body);
      const wrapped = doc.splitTextToSize(`• ${item.text}`, cW - s(16));
      doc.text(wrapped, mL + s(10), y);
      y += wrapped.length * s(11.5);
      continue;
    }

    // ── Body text ──
    doc.setFont("helvetica", "normal");
    doc.setFontSize(FS.body);
    doc.setTextColor(...C.body);
    const wrapped = doc.splitTextToSize(item.text, cW);
    doc.text(wrapped, mL, y);
    y += wrapped.length * s(11.5);
  }

  doc.save(filename);
}

// ─── DOCX Export ──────────────────────────────────────────────────────────────

/** Export resume as a properly formatted ATS-ready DOCX */
export async function exportAsDOCX(text: string, filename = "resume-optimized.docx") {
  const children: Paragraph[] = [];

  for (const item of parseResumeLines(text)) {
    if (item.type === "blank") {
      children.push(new Paragraph({ text: "", spacing: { after: 30 } }));
      continue;
    }
    if (item.type === "name") {
      children.push(new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 30 },
        children: [new TextRun({ text: item.text, bold: true, size: 34, font: "Calibri", color: "0F2557" })],
      }));
      continue;
    }
    if (item.type === "contact") {
      children.push(new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 100 },
        children: [new TextRun({ text: item.text, size: 17, font: "Calibri", color: "64748B" })],
      }));
      continue;
    }
    if (item.type === "section") {
      children.push(new Paragraph({
        spacing: { before: 180, after: 60 },
        children: [new TextRun({
          text: item.text, bold: true, size: 20, font: "Calibri", color: "0F2557",
          underline: { type: UnderlineType.SINGLE },
        })],
      }));
      continue;
    }
    if (item.type === "role") {
      children.push(new Paragraph({
        spacing: { before: 80, after: 30 },
        children: [
          new TextRun({ text: item.title, bold: true, size: 19, font: "Calibri", color: "111827" }),
          new TextRun({ text: `  ${item.right}`, italics: true, size: 17, font: "Calibri", color: "6B7280" }),
        ],
      }));
      continue;
    }
    if (item.type === "bullet") {
      children.push(new Paragraph({
        indent: { left: 320, hanging: 220 },
        spacing: { after: 40 },
        children: [new TextRun({ text: `• ${item.text}`, size: 18, font: "Calibri", color: "1F2937" })],
      }));
      continue;
    }
    // body
    children.push(new Paragraph({
      spacing: { after: 40 },
      children: [new TextRun({ text: item.text, size: 18, font: "Calibri", color: "1F2937" })],
    }));
  }

  const docFile = new Document({
    sections: [{
      properties: { page: { margin: { top: 600, right: 600, bottom: 600, left: 600 } } },
      children,
    }],
  });
  const blob = await Packer.toBlob(docFile);
  saveAs(blob, filename);
}
