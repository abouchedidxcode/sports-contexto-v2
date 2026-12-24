import { signatureFacts } from "../../engine/hints";
import type { Player } from "../../engine/types";
import type { Context, Joined } from "./context";
import { AS_OF } from "./context";

export type FactKind = ReturnType<typeof signatureFacts>[number]["kind"];

const TIER_POINTS: Record<number, number> = { 0: 4, 1: 30, 2: 22, 3: 10 };

/** How likely a fan is to notice an error: tier, fame and pageviews. 0-50. */
export const noticeability = (p: Player): number => TIER_POINTS[p.tier] as number + Math.min(20, Math.max(p.pop ?? 0, p.stature) / 5);

export const isRecent = (p: Player): boolean => p.last >= AS_OF - 1;

export interface Slot { text: string; exposure: number }

/** Where a signature-fact kind lands in the four hints for this answer today (hint 3 is the top fact, hint 4 the next distinct kind). */
export function hintSlot(ctx: Context, j: Joined, kind: FactKind): Slot {
  const facts = signatureFacts(ctx.u, j.idx);
  const sig = facts[0];
  if (sig?.kind === kind) return { text: "hint 3 (Signature), stated as a fact", exposure: 60 };
  const second = facts.find((f) => f !== sig && f.kind !== sig?.kind);
  if (second?.kind === kind) return { text: "hint 4 (Identifier), stated as a fact", exposure: 50 };
  const rank = facts.findIndex((f) => f.kind === kind);
  return rank < 0 ? { text: "not in hints today", exposure: 0 } : { text: `hint pool only (fact rank ${rank + 1}; not selected today)`, exposure: 18 };
}

export const seasonCount = (p: Player): number => new Set(p.stints.map((s) => s[0])).size;
export const joinText = (parts: string[]): string => parts.filter(Boolean).join("; ");
export const clean = (s: string): string => s.replace(/[\t\r\n]+/g, " ").trim();
