import { create } from "zustand";
import type { ATSScoreResult } from "@/lib/ats-scoring";

interface ATSState {
  resumeText: string;
  jobDescription: string;
  scoreResult: ATSScoreResult | null;
  optimizedResume: string | null;
  setResumeText: (v: string) => void;
  setJobDescription: (v: string) => void;
  setScoreResult: (v: ATSScoreResult | null) => void;
  setOptimizedResume: (v: string | null) => void;
  reset: () => void;
}

const defaultScoreResult = null;
const defaultOptimized = null;

export const useATSStore = create<ATSState>((set) => ({
  resumeText: "",
  jobDescription: "",
  scoreResult: defaultScoreResult,
  optimizedResume: defaultOptimized,
  setResumeText: (v) => set({ resumeText: v }),
  setJobDescription: (v) => set({ jobDescription: v }),
  setScoreResult: (v) => set({ scoreResult: v }),
  setOptimizedResume: (v) => set({ optimizedResume: v }),
  reset: () =>
    set({
      resumeText: "",
      jobDescription: "",
      scoreResult: defaultScoreResult,
      optimizedResume: defaultOptimized,
    }),
}));
