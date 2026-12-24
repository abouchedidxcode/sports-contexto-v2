import crypto from "node:crypto";
import { signRef, verifyRef, TOKEN_TTL_MS } from "@/engine/schedule";
import { ROUND_COUNT } from "@/engine/gauntlet";
import type { GauntletRef } from "@/lib/shared/types";

const DAILY_PROOF_TTL_MS = 14 * 24 * 3_600_000;
/** How long a sealed token for this gauntlet stays valid: 14 days for a daily chain, 24 hours for a random one. */
export const tokenTtl = (ref: GauntletRef): number => (ref.mode === "practice" ? TOKEN_TTL_MS : DAILY_PROOF_TTL_MS);

/** Identifies one gauntlet so a proof cannot be replayed against another one. The preview chain changes daily, so it includes the date. */
export function progressKey(ref: GauntletRef, today: string): string {
  if (ref.mode === "practice") return `p:${crypto.createHash("sha256").update(ref.token).digest("hex").slice(0, 16)}`;
  return ref.n === 0 ? `d:0:${today}` : `d:${ref.n}`;
}

/** Sealed, tamper-proof statement "rounds up to `unlocks` are open on this gauntlet". Undefined after the last round. */
export function issueProof(ref: GauntletRef, unlocks: number, secret: string, today: string, now: Date): string | undefined {
  if (unlocks > ROUND_COUNT) return undefined;
  return signRef({ t: "p", k: progressKey(ref, today), r: unlocks }, secret, now.getTime(), tokenTtl(ref));
}

/** Round 1 is always open. Any later round needs a proof for this gauntlet that unlocks at least that round. */
export function proofAllows(ref: GauntletRef, round: number, proof: string | undefined, secret: string, today: string, now: Date): boolean {
  if (round <= 1) return true;
  if (!proof) return false;
  const claims = verifyRef(proof, secret, now.getTime());
  return claims !== null && claims["t"] === "p" && claims["k"] === progressKey(ref, today) && typeof claims["r"] === "number" && claims["r"] >= round;
}
