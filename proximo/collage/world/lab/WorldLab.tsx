"use client";
import { useRef, useState } from "react";
import { Vector3 } from "three";
import type { StageFrame, Zone } from "../../contract";
import { LabCanvas } from "../../engine/LabCanvas";
import type { LabStage } from "../../engine/lab";
import { createWorld, type BookState, type BookWorld } from "..";
import { answersFor, roundView } from "./rounds";
import { playFrame, shotOf, titleFrame, type ViewName } from "./views";

const ZONES: readonly Zone[] = ["far", "deep", "three", "midrange", "paint", "rim"];
const VIEWS: readonly ViewName[] = ["home", "rim", "low", "wide", "floor", "top"];
const MOODS = ["quiet", "murmur", "lean", "jump"] as const;

/** The same handles for buttons, URL parameters and capture scripts. */
export interface WorldHands {
  round(index: number): void;
  turn(index: number): void;
  cover(players?: number): void;
  finale(): void;
  reach(zone: Zone): void;
  view(name: ViewName, seconds?: number): void;
  crowd(mood: (typeof MOODS)[number]): void;
  stomp(x: number, z: number, power?: number): void;
  heat(level: number): void;
  prepare(index: number): void;
  shot(state: BookState, seconds?: number): void;
}
declare global { interface Window { __world?: WorldHands } }

function handsFor(stage: LabStage): WorldHands {
  const { rig } = stage;
  const world = stage.world as BookWorld;
  /** What the interface covers, at once instead of gliding there. */
  const cover = (frame: StageFrame): void => { stage.resize(frame); Object.assign(rig.frame, frame); };
  return {
    round: (index) => { cover(playFrame()); void world.open(roundView(index)); },
    turn: (index) => { void world.turn(roundView(index)); },
    cover: (players = 0) => { cover(titleFrame()); void world.cover(answersFor(players)); void rig.move(world.shotFor("cover"), 0); },
    finale: () => { void world.finale(answersFor(7), 700, ""); },
    reach: (zone) => world.reach(zone),
    view: (name, seconds = 0) => { void rig.move(shotOf(name), seconds); },
    crowd: (mood) => world.crowd(mood, 1),
    stomp: (x, z, power = 1) => world.stomp(new Vector3(x, 0, z), power),
    heat: (level) => world.heat(level),
    prepare: (index) => { void world.prepare(index); },
    shot: (state, seconds = 0) => { void rig.move(world.shotFor(state), seconds); },
  };
}

export function WorldLab(): React.ReactElement {
  const hands = useRef<WorldHands | null>(null);
  const [round, setRound] = useState(1);
  const arrive = (stage: LabStage): void => {
    const wanted = new URLSearchParams(window.location.search);
    const made = handsFor(stage);
    hands.current = made;
    window.__world = made;
    stage.resize(playFrame());
    const first = Number(wanted.get("round") ?? 4);
    setRound(first);
    if (wanted.get("state") === "cover") made.cover(Number(wanted.get("players") ?? 0)); else made.round(first);
    if (wanted.get("reach")) made.reach(wanted.get("reach") as Zone);
    if (wanted.get("state") !== "cover") made.view((wanted.get("view") as ViewName | null) ?? "home");
  };
  const button = (label: string, act: (to: WorldHands) => void): React.ReactElement => (
    <button key={label} type="button" onClick={() => { if (hands.current) act(hands.current); }} style={{ font: "12px sans-serif", padding: "6px 8px", minHeight: 30 }}>{label}</button>
  );
  const go = (next: number, how: "round" | "turn") => (to: WorldHands): void => { const index = ((next - 1 + 7) % 7) + 1; setRound(index); to[how](index); };
  return (
    <>
      <LabCanvas parts={{ world: createWorld }} onStage={arrive} />
      <div data-lab-buttons style={{ position: "fixed", left: 0, right: 0, bottom: 0, display: "flex", flexWrap: "wrap", gap: 4, padding: 6 }}>
        {button("cover", (to) => to.cover())}
        {button("saved cover", (to) => to.cover(4))}
        {[1, 2, 3, 4, 5, 6, 7].map((index) => button(`open ${index}`, go(index, "round")))}
        {button("turn page", go(round + 1, "turn"))}
        {button("finale", (to) => to.finale())}
        {ZONES.map((zone) => button(zone, (to) => to.reach(zone)))}
        {MOODS.map((mood) => button(mood, (to) => to.crowd(mood)))}
        {button("stomp", (to) => to.stomp(1.4, 6.2))}
        {button("heat", (to) => to.heat(1))}
        {VIEWS.map((view) => button(view, (to) => to.view(view, 0.8)))}
      </div>
    </>
  );
}
