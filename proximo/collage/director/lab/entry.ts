import { createCast } from "../../cast";
import { createLabStage, type LabParts, type LabStage } from "../../engine/lab";
import { createWorld } from "../../world";
import { createChoreographer } from "../choreographer";
import { createCardCast, createCardWorld } from "./cards";
import { playList } from "./script";

/**
 * The director's lab without a server and without React, for `collage/director/tools`. Same stage, same query as MotionLab: `play`, `cards`,
 * `keyboard`, `calm`, `clock=manual`, `quality=auto`, and `top`, `right`, `bottom`, `left` in pixels for what the interface covers.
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
const inset = (name: string, otherwise: number): number => Number(query.get(name) ?? otherwise);
const keyboard = query.get("keyboard") === "1";

/** Tells the stage what the window and the interface look like right now, as the real interface does after a turn of the phone. */
function measure(stage: LabStage): void {
  const { innerWidth: width, innerHeight: height } = window;
  const wide = width >= 900;
  stage.resize({
    width, height, keyboard, right: inset("right", 0), left: inset("left", 0),
    top: inset("top", wide ? 78 : 60), bottom: inset("bottom", keyboard ? Math.round(height * 0.57) : wide ? 170 : Math.min(230, Math.round(height * 0.3))),
  });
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
