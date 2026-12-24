import { createCast } from "../../cast";
import { createLabStage, type LabParts, type LabStage } from "../../engine/lab";
import { createWorld } from "../../world";
import type { StageFrame } from "../../contract";
import { createChoreographer } from "../choreographer";
import { createCardCast, createCardWorld } from "./cards";
import { coveredBy } from "./covered";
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

/** `cards=world`, `cards=cast` or `cards=both` puts stand-ins in their place. */
const cards = query.get("cards") ?? "";
const parts: LabParts = {
  world: cards === "world" || cards === "both" ? createCardWorld : createWorld, cast: cards === "cast" || cards === "both" ? createCardCast : createCast, choreographer: createChoreographer,
};
const keyboard = query.get("keyboard") === "1";

/** What the window and the interface look like right now, as the real interface tells it after a turn of the phone. */
function frameNow(): StageFrame {
  const { innerWidth: width, innerHeight: height } = window;
  const usual = coveredBy(width, height, keyboard);
  const inset = (name: keyof typeof usual): number => Number(query.get(name) ?? usual[name]);
  return { width, height, keyboard, top: inset("top"), right: inset("right"), bottom: inset("bottom"), left: inset("left") };
}
const measure = (stage: LabStage): void => stage.resize(frameNow());

/** Sheets of paper where the interface will lie, so a picture is judged by what a player gets to see of it. */
if (query.get("dock") === "1") {
  const { top, right, bottom } = frameNow();
  const sheets = [{ top: "0", left: "0", right: `${right}px`, height: `${Math.max(top - 6, 0)}px` }, { bottom: "0", left: "0", right: `${right}px`, height: `${Math.max(bottom - 6, 0)}px` }, { top: "0", bottom: "0", right: "0", width: `${Math.max(right - 6, 0)}px` }];
  for (const place of sheets) {
    const sheet = document.createElement("div");
    Object.assign(sheet.style, { position: "fixed", background: "#efe6d3", zIndex: "2", ...place });
    document.body.append(sheet);
  }
}
const begin = (): LabStage => {
  const stage = createLabStage(canvas, parts, { quality: query.get("quality") === "auto" ? "auto" : "high", calm: query.get("calm") === "1" });
  measure(stage);
  return stage;
};
let stage = begin();
window.addEventListener("resize", () => measure(stage));

const play = (list: string): Promise<void> => playList(stage, list, (seconds) => stage.motions.wait(seconds).done);
declare global { interface Window { __lab?: { play(list: string): Promise<void>; again(): void } } }
/* `again` is what React does to every component while developing: gone and back on the same canvas. */
window.__lab = { play, again: () => { stage.dispose(); stage = begin(); } };
const list = query.get("play");
if (list) { if (query.get("clock") === "manual") void play(list); else void stage.ready.then(() => play(list)); }
