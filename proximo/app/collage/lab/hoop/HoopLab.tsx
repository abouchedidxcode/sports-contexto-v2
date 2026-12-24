"use client";

import { useEffect, useRef, useState, type ReactElement } from "react";
import { Group, Vector3 } from "three";
import { LabCanvas } from "@/collage/engine/LabCanvas";
import type { LabParts, LabStage } from "@/collage/engine/lab";
import { createBall } from "@/collage/ball";
import { createHoop } from "@/collage/hoop";
import type { Ball, Hoop } from "@/collage/contract/parts";
import type { CreateWorld, World } from "@/collage/contract/show";
import type { StageContext } from "@/collage/contract/engine";
import { paletteFor } from "@/collage/contract/palettes";
import { still } from "@/collage/engine/still";

interface LabWorld extends World { readonly hoop: Hoop; readonly ball: Ball }

const createLabWorld: CreateWorld = (stage: StageContext): LabWorld => {
  const root = new Group();
  const hoop = createHoop(stage);
  const ball = createBall(stage);
  root.add(hoop.root, ball.object);
  ball.place(new Vector3(0.8, 2.5, 1.8), [0, 0, 0, 1]);
  const world: LabWorld = {
    root, hoop, ball,
    update: (clock) => hoop.update(clock),
    dispose: () => { hoop.dispose(); ball.dispose(); root.removeFromParent(); },
    cover: still, open: still, turn: still, finale: still,
    swish: (power) => { hoop.swish(power); ball.streak(power); },
    rattle: (power) => { hoop.rattle(power); },
    stomp: () => undefined, reach: () => undefined, crowd: () => undefined, heat: () => undefined,
    floorAt: () => 0,
  };
  return world;
};

export function HoopLab(): ReactElement {
  const stageRef = useRef<LabStage | null>(null);
  const [round, setRound] = useState(1);
  const [rate, setRate] = useState(1);
  const [frame, setFrame] = useState(1);
  const parts: LabParts = { world: createLabWorld };
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const nextRound = Number(query.get("round") ?? 1);
    const nextRate = Number(query.get("slow") ?? 1);
    if (Number.isFinite(nextRound)) setRound(Math.min(7, Math.max(1, nextRound)));
    if (Number.isFinite(nextRate)) setRate(Math.min(1, Math.max(0.15, nextRate)));
    return undefined;
  }, []);
  const onStage = (stage: LabStage): void => {
    stageRef.current = stage;
    const query = new URLSearchParams(window.location.search);
    const configuredRound = Number(query.get("round") ?? round);
    const configuredRate = Number(query.get("slow") ?? rate);
    const visibleRound = Number.isFinite(configuredRound) ? Math.min(7, Math.max(1, configuredRound)) : round;
    const visibleRate = Number.isFinite(configuredRate) ? Math.min(1, Math.max(0.15, configuredRate)) : rate;
    stage.rig.move({ target: [0, 2.15, 1.6], width: 5.15, height: 5.6, pitch: 29, yaw: 0, lens: 28 }, 0);
    stage.context.clock.rate = visibleRate;
    const lab = stage.world as LabWorld;
    lab.hoop.dress(paletteFor(visibleRound), visibleRound);
    lab.hoop.rise(1);
    lab.ball.place(new Vector3(0.8, 2.5, 1.8), [0, 0, 0, 1]);
  };
  const call = (action: () => void): void => { action(); stageRef.current?.context.wake(1); };
  return (
    <div style={{ position: "fixed", inset: 0, background: "#1b1917" }}>
      <LabCanvas parts={parts} options={{ quality: "high" }} onStage={onStage} />
      <nav style={{ position: "absolute", left: 10, top: 10, display: "flex", flexWrap: "wrap", gap: 6, maxWidth: 370, font: "13px system-ui" }}>
        <button type="button" onClick={() => call(() => (stageRef.current?.world as LabWorld).hoop.swish(1))}>swish</button>
        <button type="button" onClick={() => call(() => (stageRef.current?.world as LabWorld).hoop.rattle(0.8, new Vector3(0.2, 0, 0)))}>rattle</button>
        <button type="button" onClick={() => call(() => (stageRef.current?.world as LabWorld).hoop.pull(1))}>hang</button>
        <button type="button" onClick={() => call(() => (stageRef.current?.world as LabWorld).hoop.pull(0))}>release</button>
        <button type="button" onClick={() => call(() => (stageRef.current?.world as LabWorld).hoop.rise(0))}>fold</button>
        <button type="button" onClick={() => call(() => (stageRef.current?.world as LabWorld).hoop.rise(1))}>rise</button>
        <button type="button" onClick={() => call(() => (stageRef.current?.world as LabWorld).ball.streak(1))}>streak</button>
        {[1, 2, 3, 4, 5, 6, 7].map((entry) => <button key={entry} type="button" onClick={() => { setRound(entry); const lab = stageRef.current?.world as LabWorld | undefined; lab?.hoop.dress(paletteFor(entry), entry); }}>{entry}</button>)}
        <label style={{ color: "#f4e9d0" }}>round <input value={round} min={1} max={7} type="number" onChange={(event) => { const next = Math.min(7, Math.max(1, Number(event.target.value))); setRound(next); const lab = stageRef.current?.world as LabWorld | undefined; lab?.hoop.dress(paletteFor(next), next); }} /></label>
        <label style={{ color: "#f4e9d0" }}>rate <input value={rate} min={0.15} max={1} step={0.05} type="number" onChange={(event) => { const next = Number(event.target.value); setRate(next); if (stageRef.current) stageRef.current.context.clock.rate = next; }} /></label>
        <button type="button" onClick={() => { setFrame((value) => value + 1); void stageRef.current?.loop.advance(1000 / 12); }}>frame</button>
      </nav>
    </div>
  );
}
