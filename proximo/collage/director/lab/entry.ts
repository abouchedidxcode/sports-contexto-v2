import { createCast } from "../../cast";
import { createLabStage, type LabParts } from "../../engine/lab";
import { createWorld } from "../../world";
import { createChoreographer } from "../choreographer";
import { createCardCast, createCardWorld } from "./cards";
import { playList } from "./script";

/**
 * The director's lab without a server and without React, for `collage/director/tools`. Same stage, same query as MotionLab: `play`, `cards`,
 * `keyboard`, `calm`, `clock=manual`, and `top`, `right`, `bottom`, `left` in pixels for what the interface covers.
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
const stage = createLabStage(canvas, parts, { quality: "high", calm: query.get("calm") === "1" });
const { innerWidth: width, innerHeight: height } = window;
const inset = (name: string, otherwise: number): number => Number(query.get(name) ?? otherwise);
const keyboard = query.get("keyboard") === "1";
const wide = width >= 900;
stage.resize({
  width, height, keyboard, right: inset("right", 0), left: inset("left", 0),
  top: inset("top", wide ? 78 : 60), bottom: inset("bottom", keyboard ? Math.round(height * 0.57) : wide ? 170 : 230),
});
const list = query.get("play");
const start = (): void => { if (list) void playList(stage, list, (seconds) => stage.motions.wait(seconds).done); };
if (query.get("clock") === "manual") start(); else void stage.ready.then(start);
