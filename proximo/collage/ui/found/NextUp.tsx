"use client";
import { ROUND_COUNT } from "@/engine/gauntlet";
import type { RoundState } from "@/lib/client/gauntletState";
import { Connections } from "../round/Connection";

/** Who comes next: the clue about them hangs on the player who has just been found. */
export function NextUp({ rounds, index, head }: { rounds: readonly RoundState[]; index: number; head: number }): React.ReactElement | null {
  const next = rounds[index - 1]?.nextCarry ?? null;
  if (!next) return null;
  return (
    <section className="cg-next-up">
      <h3 className="cg-kicker">Next up: player {index + 1} of {ROUND_COUNT}</h3>
      {next.links.length > 0 ? <Connections links={next.links} rounds={rounds} head={head} told /> : <p className="cg-clue-line">A new mystery player.</p>}
    </section>
  );
}
