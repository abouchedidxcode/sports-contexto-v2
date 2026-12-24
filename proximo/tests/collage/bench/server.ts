import { readFileSync } from "node:fs";
import { carry, guess, hint, newPractice, resolveGauntlet, reveal, todayInfo } from "@/lib/server/gauntlet";
import type { GauntletInfo, GauntletRef } from "@/lib/shared/types";

export interface Call { path: string; body: Record<string, unknown> }
interface Held { call: Call; go: () => void }

/** Requests that belong to the game. The rest (events, today's number, the name list) always goes straight through. */
const GAME = /^\/api\/(guess|hint|carry|reveal)$/;

/** The real server's own answers behind a `fetch` that can be held back or refused. */
export class Server {
  readonly calls: Call[] = [];
  private readonly held: Held[] = [];
  private readonly refusals: number[] = [];
  private holding = false;

  /** From now on a game request waits until the test lets it through. */
  hold(): void { this.holding = true; }
  get waiting(): Call[] { return this.held.map(({ call }) => call); }
  /** Lets the oldest waiting request through. */
  letOne(): void { this.held.shift()?.go(); }
  letAll(): void { this.holding = false; for (const { go } of this.held.splice(0)) go(); }
  /** The next game requests get these answers instead of a real one. 0 is no connection at all. */
  refuse(...statuses: number[]): void { this.refusals.push(...statuses); }
  of(path: string): Call[] { return this.calls.filter((call) => call.path === path); }
  get guessed(): string[] { return this.of("/api/guess").map(({ body }) => String(body["guessId"])); }

  readonly fetch = async (address: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const path = String(address);
    const call: Call = { path, body: typeof init?.body === "string" ? (JSON.parse(init.body) as Record<string, unknown>) : {} };
    this.calls.push(call);
    if (GAME.test(path)) {
      if (this.holding) await new Promise<void>((go) => { this.held.push({ call, go }); });
      const status = this.refusals.shift();
      if (status === 0) throw new TypeError("fetch failed");
      if (status !== undefined) return new Response(JSON.stringify({ error: "refused" }), { status });
    }
    const reply = this.answer(call);
    return new Response(JSON.stringify(reply), { status: typeof reply === "object" && reply !== null && "error" in reply ? 400 : 200, headers: { "content-type": "application/json" } });
  };

  private answer({ path, body }: Call): unknown {
    const ref = body["ref"] as GauntletRef;
    const round = Number(body["round"]);
    const proof = body["proof"] as string | undefined;
    const ledger = body["ledger"] as string | undefined;
    const now = new Date();
    switch (path) {
      case "/api/gauntlet": return todayInfo();
      case "/api/gauntlet/practice": return newPractice();
      case "/api/guess": return guess(ref, round, String(body["guessId"]), now, proof, ledger);
      case "/api/hint": return hint(ref, round, Number(body["level"]), now, proof);
      case "/api/carry": return carry(ref, round, now, proof);
      case "/api/reveal": return reveal(ref, round, now, proof, ledger);
      case "/data/search-index.json": return JSON.parse(readFileSync("public/data/search-index.json", "utf8")) as unknown;
      case "/api/event": return { ok: true };
      default: return { error: `nobody answers ${path}` };
    }
  }
}

/** The seven answers of a chain, for the test only. */
export function answersOf(info: GauntletInfo | null): string[] {
  if (!info) throw new Error("there is no chain yet");
  const resolved = resolveGauntlet(info.ref);
  if ("error" in resolved) throw new Error(resolved.error);
  return resolved.ids;
}
