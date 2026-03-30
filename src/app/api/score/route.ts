import { NextRequest, NextResponse } from "next/server";
import { computeATSScore } from "@/lib/ats-scoring";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { resumeText, jobDescription } = body as { resumeText?: string; jobDescription?: string };

    if (!resumeText || !jobDescription) {
      return NextResponse.json(
        { error: "resumeText and jobDescription are required." },
        { status: 400 }
      );
    }

    const result = computeATSScore(resumeText, jobDescription);
    return NextResponse.json(result);
  } catch (err) {
    console.error("Score error:", err);
    return NextResponse.json(
      { error: "Scoring failed." },
      { status: 500 }
    );
  }
}
