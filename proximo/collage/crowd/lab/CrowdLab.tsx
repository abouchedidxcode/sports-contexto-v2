"use client";
import { useEffect, useRef, useState } from "react";
import type { CrowdMood, StageContext } from "../../contract";
import { LabCanvas } from "../../engine/LabCanvas";
import type { LabStage } from "../../engine/lab";
import { crowdWorld, MOODS, shotOf, VIEWS, type Choice, type CrowdSet, type ViewName } from "./set";

const FIRST: Choice = { round: 4, mood: "quiet", power: 0.8, heat: 0, rise: 1, view: "play" };

/** Handles for captures: window.__crowd.pick({ mood: "jump", power: 1 }). */
declare global { interface Window { __crowd?: { pick(next: Partial<Choice>): void; now(): Choice } } }

function fromUrl(): Choice {
  const query = new URLSearchParams(window.location.search);
  const number = (name: "round" | "power" | "heat" | "rise"): number => { const value = Number(query.get(name) ?? Number.NaN); return Number.isFinite(value) ? value : FIRST[name]; };
  const mood = MOODS.find((name) => name === query.get("mood")) ?? FIRST.mood;
  const view = VIEWS.find((name) => name === query.get("view")) ?? FIRST.view;
  return { round: number("round"), power: number("power"), heat: number("heat"), rise: number("rise"), mood, view };
}

export function CrowdLab(): React.ReactElement {
  const live = useRef<{ stage: LabStage; set: CrowdSet } | null>(null);
  const chosen = useRef<Choice>(FIRST);
  const set = useRef<CrowdSet | null>(null);
  const [choice, setChoice] = useState<Choice>(FIRST);
  const [bare, setBare] = useState(true);

  const pick = (next: Partial<Choice>): void => {
    const before = chosen.current;
    const after = { ...before, ...next };
    chosen.current = after;
    setChoice(after);
    const now = live.current;
    if (!now) return;
    if (next.round !== undefined) now.set.dressAs(after.round);
    if (next.view !== undefined) void now.stage.rig.move(shotOf(now.stage.context, after.view), 0);
    if (next.rise !== undefined) now.set.stands.rise(after.rise);
    if (next.heat !== undefined) now.set.heat(after.heat);
    if (next.mood !== undefined) now.set.crowd(after.mood, after.power);
    now.stage.loop.wake(4);
  };

  useEffect(() => {
    setBare(new URLSearchParams(window.location.search).get("bare") === "1");
    window.__crowd = { pick, now: () => chosen.current };
    return () => { delete window.__crowd; };
  }, []);

  const onStage = (stage: LabStage): (() => void) => {
    const built = set.current as CrowdSet;
    live.current = { stage, set: built };
    const frame = (): void => {
      const wide = window.innerWidth > window.innerHeight;
      stage.resize({ width: window.innerWidth, height: window.innerHeight, top: wide ? 90 : 66, right: 0, bottom: wide ? 170 : 236, left: 0, keyboard: false });
      void stage.rig.move(shotOf(stage.context, chosen.current.view), 0);
    };
    window.addEventListener("resize", frame);
    frame();
    pick(fromUrl());
    return () => { window.removeEventListener("resize", frame); live.current = null; };
  };

  const button = (label: string, on: boolean, act: () => void): React.ReactElement => (
    <button key={label} type="button" onClick={act} style={{ padding: "7px 10px", border: 0, font: "600 13px system-ui", background: on ? "#f2661f" : "#f4e9d0", color: "#17120f" }}>{label}</button>
  );
  const slider = (name: "power" | "heat" | "rise"): React.ReactElement => (
    <label key={name} style={{ display: "flex", alignItems: "center", gap: 6, padding: "4px 8px", font: "600 13px system-ui", background: "#f4e9d0", color: "#17120f" }}>
      {name}<input type="range" min={0} max={1} step={0.01} value={choice[name]} onChange={(event) => pick({ [name]: Number(event.target.value) })} />
    </label>
  );

  return (
    <>
      <LabCanvas parts={{ world: (stage: StageContext) => { set.current = crowdWorld(stage); return set.current; } }} onStage={onStage} />
      {!bare && (
        <nav style={{ position: "fixed", left: 8, right: 8, bottom: 8, display: "flex", gap: 6, flexWrap: "wrap" }}>
          {MOODS.map((mood: CrowdMood) => button(mood, choice.mood === mood, () => pick({ mood })))}
          {[1, 2, 3, 4, 5, 6, 7].map((round) => button(`${round}`, choice.round === round, () => pick({ round })))}
          {VIEWS.map((view: ViewName) => button(view, choice.view === view, () => pick({ view })))}
          {slider("power")}{slider("heat")}{slider("rise")}
        </nav>
      )}
    </>
  );
}
