import { createContext, useContext } from "react";
import type { Answer, Catalog, Help, LearningState } from "@/lib/learning";

export const tutorName = "Olimpio";

export type ReportReason = "conteudo" | "incorreto" | "tecnico" | "outro";

export type Message = {
  role: "tutor" | "student";
  text: string;
  missionId?: string;
  offerEnd?: boolean;
  offerChange?: boolean;
  quiet?: boolean;
  pendingId?: number;
};

type LearningSession = {
  state: LearningState;
  catalog: Catalog;
  busy: boolean;
  answer: (questionId: string, optionId: string) => Promise<Answer | undefined>;
  help: (questionId: string, kind: Help) => Promise<string | undefined>;
  activityHistory: string[];
  startActivity: (activityId: string) => void;
  reset: () => Promise<boolean>;
  end: () => Promise<boolean>;
  conversations: Record<string, Message[]>;
  send: (text: string, context: string) => boolean;
  report: (
    context: string,
    reason: ReportReason,
    description: string,
  ) => Promise<{ reportId?: string; error?: string } | undefined>;
};

export const LearningContext = createContext<LearningSession | null>(null);

export function useLearning() {
  const value = useContext(LearningContext);
  if (!value) throw new Error("LearningProvider is required");
  return value;
}
