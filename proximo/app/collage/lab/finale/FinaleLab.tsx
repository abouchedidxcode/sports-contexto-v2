"use client";
import { useRef, useState } from "react";
import { createCast } from "@/collage/cast";
import type { AnswerView, PickView, RoundView, StageEvent } from "@/collage/contract";
import { createChoreographer } from "@/collage/director/choreographer";
import type { LabParts, LabStage } from "@/collage/engine/lab";
import { LabCanvas } from "@/collage/engine/LabCanvas";
import { createWorld } from "@/collage/world";
import { picks } from "../cast/people";
import { coveredByTheEnd } from "./window";

const asked = (name: string): string => (typeof window === "undefined" ? "" : new URLSearchParams(window.location.search).get(name) ?? "");
declare global { interface Window { __finale?: { ready: Promise<void>; send(word: string): void } } }

const roundOf = (index: number, chain: AnswerView[]): RoundView => ({ index, title: "", guesses: [], hints: [], links: [], chain, answer: null });
const answersOf = (people: readonly PickView[], how: string): AnswerView[] =>
  people.map((pick, i) => ({ ...pick, round: i + 1, how: how[i] === "p" ? "passed" : "solved", points: 0, tier: null, foresight: 0, links: [] }));

/** Who and how come from the address and from nowhere else: a chain is an answer. `from=cover` opens a finished magazine, `then=open|cover` leaves again. */
export function FinaleLab(): React.ReactElement {
  const stage = useRef<LabStage | null>(null);
  const [parts] = useState<LabParts>(() => ({ world: createWorld, cast: createCast, choreographer: createChoreographer }));
  const onStage = (next: LabStage): void => {
    stage.current = next;
    const fit = (): void => { const { innerWidth: width, innerHeight: height } = window; next.resize({ width, height, keyboard: false, ...coveredByTheEnd(width, height) }); };
    fit();
    window.addEventListener("resize", fit);
    if (asked("calm") === "1") next.setCalm(true);
    let chain: AnswerView[] = [];
    const words: Record<string, () => StageEvent> = {
      cover: () => ({ type: "cover", chain }), court: () => ({ type: "open", round: roundOf(7, chain.slice(0, 6)) }),
      finale: () => ({ type: "finale", chain, total: 0, band: "" }), open: () => ({ type: "open", round: roundOf(1, []) }),
    };
    const send = (word: string): void => { const event = words[word]; if (event) next.send(event()); };
    const ready = picks(asked("who").split(",")).then(async (people) => {
      chain = answersOf(people, asked("how"));
      send(asked("from") === "cover" ? "cover" : "court");
      next.skip();
    });
    window.__finale = { ready, send };
    if (asked("clock") !== "manual") void ready.then(() => window.setTimeout(() => send("finale"), Number(asked("wait") || 900)));
  };
  return <LabCanvas parts={parts} options={{ quality: (asked("quality") || "high") as "high" }} onStage={onStage} />;
}
