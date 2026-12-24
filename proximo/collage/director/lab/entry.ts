import { createLabStage, type LabParts, type LabStage } from "../../engine/lab";
import type { StageEvent, StageFrame } from "../../contract";
import { createChoreographer } from "../choreographer";
import { createCardCast, createCardWorld } from "./cards";
import { coveredBy, layTheTable, type Phase } from "./covered";
import { playList } from "./script";

/**
 * The director's lab without a server and without React, for `collage/director/tools`. Same stage, same query as MotionLab: `play`, `cards`,
 * `keyboard`, `calm`, `clock=manual`, `quality=auto`, `dock`, and `top`, `right`, `bottom`, `left` in pixels for what the interface covers.
 */
const query = new URLSearchParams(window.location.search);
const canvas = document.createElement("canvas");
Object.assign(document.body.style, { margin: "0", background: "#1b1917", overflow: "hidden" });
Object.assign(canvas.style, { position: "fixed", inset: "0", width: "100%", height: "100%", display: "block" });
document.body.append(canvas);

/** `cards=world`, `cards=cast` or `cards=both` puts stand-ins in their place. What is left out is never even loaded, so its broken moment is not mine. */
const cards = query.get("cards") ?? "";
const parts: LabParts = {
  world: cards === "world" || cards === "both" ? createCardWorld : (await import("../../world")).createWorld,
  cast: cards === "cast" || cards === "both" ? createCardCast : (await import("../../cast")).createCast,
  choreographer: createChoreographer,
};
const keyboard = query.get("keyboard") === "1";
let phase: Phase = "playing";

/** What the window and the interface look like right now, as the real interface tells it: after a turn of the phone, while a player comes out, with their card. */
function frameNow(): StageFrame {
  const { innerWidth: width, innerHeight: height } = window;
  const usual = coveredBy(width, height, keyboard, phase);
  const inset = (name: keyof typeof usual): number => (phase === "playing" ? Number(query.get(name) ?? usual[name]) : usual[name]);
  return { width, height, keyboard: keyboard && phase === "playing", top: inset("top"), right: inset("right"), bottom: inset("bottom"), left: inset("left") };
}
const measure = (stage: LabStage): void => {
  const frame = frameNow();
  stage.resize(frame);
  if (query.get("dock") === "1") layTheTable(frame, phase);
};

const begin = (): LabStage => {
  const stage = createLabStage(canvas, parts, { quality: query.get("quality") === "auto" ? "auto" : "high", calm: query.get("calm") === "1" });
  measure(stage);
  return stage;
};
let stage = begin();
window.addEventListener("resize", () => measure(stage));

/** The interface leaves the page to the stage while a player comes out, and puts the card there when the stage is through. */
const watch = ({ type }: StageEvent, over: boolean): void => {
  const next: Phase = type === "reveal" ? (over ? "found" : "uncovering") : type === "turn" || type === "open" ? "playing" : phase;
  if (next === phase) return;
  phase = next;
  measure(stage);
};
const play = (list: string): Promise<void> => playList(stage, list, (seconds) => stage.motions.wait(seconds).done, watch);
declare global { interface Window { __lab?: { play(list: string): Promise<void>; again(): void } } }
/* `again` is what React does to every component while developing: gone and back on the same canvas. */
window.__lab = { play, again: () => { stage.dispose(); stage = begin(); } };
const list = query.get("play");
if (list) { if (query.get("clock") === "manual") void play(list); else void stage.ready.then(() => play(list)); }
