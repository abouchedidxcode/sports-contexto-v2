"use client";
import { useRef, useState } from "react";
import { LabCanvas } from "../../engine/LabCanvas";
import type { LabParts, LabStage } from "../../engine/lab";
import { createCast } from "../../cast";
import { createWorld } from "../../world";
import { createChoreographer } from "../choreographer";
import { createCardCast, createCardWorld } from "./cards";
import { playList } from "./script";

const WORDS = ["cover", "open:1", "g:900", "g:300", "g:80", "g:30", "g:9", "g:4", "worse:500", "hint:1", "solve:1", "solve:7", "pass:1", "turn:2", "turn:7", "finale"] as const;
const asked = (name: string): string | null => (typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get(name));

/** The director on trial. `?cards=world`, `cast` or `both` puts bare cards in their place, `?play=open,g:4,solve:1` runs a list, `?calm=1` is reduced motion. */
export function MotionLab(): React.ReactElement {
  const stage = useRef<LabStage | null>(null);
  const [parts] = useState<LabParts>(() => {
    const cards = asked("cards") ?? "";
    return { world: cards === "world" || cards === "both" ? createCardWorld : createWorld, cast: cards === "cast" || cards === "both" ? createCardCast : createCast, choreographer: createChoreographer };
  });
  const onStage = (next: LabStage): void => {
    stage.current = next;
    const { innerWidth: width, innerHeight: height } = window;
    const wide = width > height;
    next.resize({ width, height, top: wide ? 76 : height * 0.14, right: wide ? width * 0.3 : 0, bottom: wide ? 24 : height * 0.29, left: 0, keyboard: asked("keyboard") === "1" });
    if (asked("calm") === "1") next.setCalm(true);
    const list = asked("play");
    if (list) void playList(next, list, (seconds) => next.motions.wait(seconds).done);
  };
  const play = (word: string): void => { if (stage.current) void playList(stage.current, word, (seconds) => (stage.current as LabStage).motions.wait(seconds).done); };
  return (
    <>
      <LabCanvas parts={parts} options={{ quality: "high" }} onStage={onStage} />
      {asked("bare") !== "1" && (
        <nav style={{ position: "fixed", left: 8, right: 8, bottom: 8, display: "flex", flexWrap: "wrap", gap: 4 }}>
          {WORDS.map((word) => <button key={word} type="button" onClick={() => play(word)} style={{ font: "12px system-ui", padding: "6px 8px" }}>{word}</button>)}
          <button type="button" onClick={() => stage.current?.skip()} style={{ font: "12px system-ui", padding: "6px 8px" }}>hurry</button>
        </nav>
      )}
    </>
  );
}
