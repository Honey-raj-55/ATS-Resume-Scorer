import { NextRequest, NextResponse } from "next/server";

// Dynamic import for Node-only modules
async function getPdfParse() {
  const pdfParse = await import("pdf-parse");
  return pdfParse.default;
}

async function getMammoth() {
  return import("mammoth");
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json(
        { error: "Please upload a resume file." },
        { status: 400 }
      );
    }

    const name = (file as any).name?.toString().toLowerCase() || "";
    const type = file.type || "";

    // PDF
    if (type.includes("pdf") || name.endsWith(".pdf")) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const pdfParse = await getPdfParse();
      const data = await pdfParse(buffer);
      const extractedText = (data.text || "").trim();

      // Guard against image-only / scanned PDFs that return no text
      if (extractedText.length < 50) {
        return NextResponse.json(
          {
            error:
              "This PDF appears to be image-based or scanned — no text could be extracted. " +
              "Please copy-paste your resume text into the text area below instead.",
          },
          { status: 400 }
        );
      }

      return NextResponse.json({
        text: extractedText,
        pages: data.numpages ?? 0,
        kind: "pdf",
      });
    }

    // DOCX
    if (
      type.includes("wordprocessingml") ||
      type.includes("msword") ||
      name.endsWith(".docx") ||
      name.endsWith(".doc")
    ) {
      const buffer = Buffer.from(await file.arrayBuffer());
      const mammoth = await getMammoth();
      const result = await mammoth.extractRawText({ buffer });
      const extractedText = (result.value || "").trim();

      if (extractedText.length < 50) {
        return NextResponse.json(
          { error: "Could not extract text from this DOCX. Please paste your resume text directly." },
          { status: 400 }
        );
      }

      return NextResponse.json({
        text: extractedText,
        pages: 0,
        kind: "docx",
      });
    }

    // Plain text formats
    if (
      type.startsWith("text/") ||
      name.endsWith(".txt") ||
      name.endsWith(".md")
    ) {
      const text = await file.text();
      return NextResponse.json({
        text,
        pages: 0,
        kind: "text",
      });
    }

    return NextResponse.json(
      {
        error:
          "Unsupported file type. Please upload PDF, DOCX, or plain text (.txt).",
      },
      { status: 400 }
    );
  } catch (err) {
    console.error("File parse error:", err);
    return NextResponse.json(
      { error: "Failed to parse file. Ensure it is a valid, text-based document." },
      { status: 500 }
    );
  }
}
