import { guess, hint, reveal } from "@/lib/server/gauntlet";
import type { AnswerCard, GauntletRef } from "@/lib/shared/types";

export interface WalkStep { round: number; answer: AnswerCard; proof: string | undefined }

/** Passes through all seven rounds in order the way a real client does, threading the proof that opens each round. */
export function walkAnswers(ref: GauntletRef, now: Date = new Date()): WalkStep[] {
  const steps: WalkStep[] = [];
  let proof: string | undefined;
  for (let round = 1; round <= 7; round++) {
    const out = reveal(ref, round, now, proof);
    if (!("answer" in out)) throw new Error(`round ${round}: ${out.error}`);
    steps.push({ round, answer: out.answer, proof });
    proof = out.proof;
  }
  return steps;
}

export const hintAt = (ref: GauntletRef, step: WalkStep, level: number, now: Date = new Date()): ReturnType<typeof hint> => hint(ref, step.round, level, now, step.proof);
export const solveAt = (ref: GauntletRef, step: WalkStep, now: Date = new Date()): ReturnType<typeof guess> => guess(ref, step.round, step.answer.id, now, step.proof);
