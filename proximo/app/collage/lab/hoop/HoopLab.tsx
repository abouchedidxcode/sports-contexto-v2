"use client";

import { useRef, type ReactElement } from "react";
import { Group, Vector3 } from "three";
import { createBall } from "@/collage/ball";
import type { StageContext } from "@/collage/contract/engine";
import { paletteFor } from "@/collage/contract/palettes";
import type { Ball, Hoop } from "@/collage/contract/parts";
import type { CreateWorld, World } from "@/collage/contract/show";
import type { Quat } from "@/collage/contract/figure";
import type { Shot } from "@/collage/contract/engine";
import { LabCanvas } from "@/collage/engine/LabCanvas";
import type { LabStage } from "@/collage/engine/lab";
import { still } from "@/collage/engine/still";
import { restShot } from "@/collage/director/shots";
import { createHoop } from "@/collage/hoop";
import { openPage } from "./place";

interface HoopWorld extends World { readonly hoop: Hoop; readonly ball: Ball; show(round: number): void }
type View = "home" | "goal" | "close" | "low" | "side" | "play";

/** The playing view, the angle of the approved picture, the push-in of a solve, and two views that part the layers. */
const VIEWS: Record<Exclude<View, "play">, Shot> = {
  home: { target: [0, 2.3, 0], width: 4.2, height: 5.2, pitch: 23, yaw: 0, lens: 19 },
  goal: { target: [0, 2.35, 0], width: 3.98, height: 4.26, pitch: 23, yaw: 0, lens: 19 },
  close: { target: [0, 2.95, 0], width: 1.45, height: 2.4, pitch: 14, yaw: 0, lens: 24 },
  low: { target: [0, 2.6, -0.5], width: 4.4, height: 5, pitch: 8, yaw: -10, lens: 22 },
  side: { target: [0, 2.6, -0.5], width: 4.4, height: 5, pitch: 14, yaw: 24, lens: 22 },
};

/** The hoop alone on black, or with `?place=1` on the page it belongs to. */
const createHoopWorld: CreateWorld = (stage: StageContext): HoopWorld => {
  const root = new Group();
  const page = new URLSearchParams(window.location.search).has("place") ? openPage(stage) : null;
  const hoop = page?.hoop ?? createHoop(stage);
  const ball = createBall(stage);
  root.add(page?.root ?? hoop.root, ball.object);
  return {
    root, hoop, ball,
    show: (round) => { if (page) { void page.dress(round); page.hurry(); } else hoop.dress(paletteFor(round), round); },
    update: (clock) => (page ?? hoop).update(clock),
    dispose: () => { (page ?? hoop).dispose(); ball.dispose(); root.removeFromParent(); },
    cover: still, open: still, turn: still, finale: still,
    swish: (power) => hoop.swish(power),
    rattle: (power) => hoop.rattle(power),
    stomp: () => undefined, reach: () => undefined, crowd: () => undefined, heat: () => undefined, floorAt: () => 0,
  };
};

/** The same handles for buttons and for capture scripts. */
export interface HoopHands {
  round(index: number): void;
  view(name: View): void;
  hoop: Hoop;
  ball(x: number, y: number, z: number, turn: Quat, streak?: number): void;
}
declare global { interface Window { __hoop?: HoopHands } }

export function HoopLab(): ReactElement {
  const hands = useRef<HoopHands | null>(null);
  const arrive = (stage: LabStage): void => {
    const query = new URLSearchParams(window.location.search);
    const { hoop, ball, show } = stage.world as HoopWorld;
    const at = new Vector3();
    const made: HoopHands = {
      hoop,
      round: (index) => { show(index); stage.context.wake(0.2); },
      view: (name) => { void stage.rig.move(name === "play" ? restShot(stage.rig.frame) : VIEWS[name], 0); },
      ball: (x, y, z, turn, streak = 0) => { ball.place(at.set(x, y, z), turn); ball.streak(streak); },
    };
    hands.current = made;
    window.__hoop = made;
    made.round(Number(query.get("round") ?? 4));
    made.view((query.get("view") as View | null) ?? "home");
    made.ball(0.72, 3.42, -0.3, [0.2, 0.3, -0.35, 0.86], 0);
  };
  const button = (label: string, act: (to: HoopHands) => void): ReactElement => <button key={label} type="button" onClick={() => { if (hands.current) act(hands.current); }}>{label}</button>;
  return (
    <>
      <LabCanvas parts={{ world: createHoopWorld }} options={{ quality: "high" }} onStage={arrive} />
      <nav data-lab-buttons style={{ position: "fixed", left: 8, bottom: 8, display: "flex", flexWrap: "wrap", gap: 6, maxWidth: 370, font: "13px sans-serif" }}>
        {button("swish", (to) => to.hoop.swish(1))}
        {button("rattle", (to) => to.hoop.rattle(0.8, new Vector3(0.36, 3.05, 0.2)))}
        {button("hang", (to) => to.hoop.pull(1))}
        {button("let go", (to) => to.hoop.pull(0))}
        {button("fold", (to) => to.hoop.rise(0))}
        {button("rise", (to) => to.hoop.rise(1))}
        {[1, 2, 3, 4, 5, 6, 7].map((round) => button(String(round), (to) => to.round(round)))}
        {([...Object.keys(VIEWS), "play"] as View[]).map((view) => button(view, (to) => to.view(view)))}
      </nav>
    </>
  );
}
