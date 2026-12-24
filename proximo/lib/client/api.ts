import type { CarryDTO, GauntletInfo, GauntletRef, GuessResult, HintResult, RevealResult } from "@/lib/shared/types";
import type { GamesReply } from "@/lib/shared/games";
import { forwardEvent } from "@/lib/client/ga";

export class ApiError extends Error {
  constructor(readonly status: number, url: string) { super(`${url} ${status}`); }
}

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) throw new ApiError(res.status, url);
  return (await res.json()) as T;
}

export const api = {
  async today(): Promise<GauntletInfo> {
    const res = await fetch("/api/gauntlet", { cache: "no-store" });
    if (!res.ok) throw new ApiError(res.status, "gauntlet");
    return (await res.json()) as GauntletInfo;
  },
  async games(): Promise<GamesReply> {
    const res = await fetch("/api/games");
    if (!res.ok) throw new ApiError(res.status, "games");
    return (await res.json()) as GamesReply;
  },
  practice: (): Promise<GauntletInfo> => post("/api/gauntlet/practice", {}),
  guess: (ref: GauntletRef, round: number, guessId: string, proof: string | null, ledger: string | null = null): Promise<GuessResult> => post("/api/guess", { ref, round, guessId, ...(proof ? { proof } : {}), ...(ledger ? { ledger } : {}) }),
  hint: (ref: GauntletRef, round: number, level: number, proof: string | null): Promise<HintResult> => post("/api/hint", { ref, round, level, ...(proof ? { proof } : {}) }),
  carry: (ref: GauntletRef, round: number, proof: string | null): Promise<{ carry: CarryDTO }> => post("/api/carry", { ref, round, ...(proof ? { proof } : {}) }),
  reveal: (ref: GauntletRef, round: number, proof: string | null, ledger: string | null = null): Promise<RevealResult> => post("/api/reveal", { ref, round, ...(proof ? { proof } : {}), ...(ledger ? { ledger } : {}) }),
  event(name: string, extra: Record<string, unknown>): void {
    forwardEvent(name, extra);
    void fetch("/api/event", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, ...extra }), keepalive: true }).catch(() => undefined);
  },
};
