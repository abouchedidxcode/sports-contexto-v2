import { WebGLRenderer } from "three";
import type { Cut, Gear, Look, MoveName, Paint, Rig } from "../../contract";
import { BALL_RADIUS, HEAD_RISE, createMoves } from "../../moves";
import { createFigureFactory } from "../factory";
import { Proof } from "./proof";

/** Scratch bench. list=move:step:inches:pounds:cut:skin:jersey:trim:face:hand:gear,... news=0|1 tall=metres low=metres */
const query = new URLSearchParams(location.search);
const canvas = document.querySelector("canvas") as HTMLCanvasElement;
const wide = Number(query.get("w") ?? 1600);
const high = Number(query.get("h") ?? 1000);
const renderer = new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(wide, high, false);
const moves = createMoves();
const factory = createFigureFactory({ renderer, quality: "high", random: () => 0.5 });
const tall = Number(query.get("tall") ?? 3);
const low = Number(query.get("low") ?? -0.15);
const news = Number(query.get("news") ?? 1);
const faces = query.get("faces") ?? "/collage/faces/";
const list = (query.get("list") ?? "stand:0:78:198:loose:9a6440:c8102e:171717:michael-jordan").split(",");

async function run(): Promise<void> {
  const proof = new Proof(Number(query.get("pitch") ?? 0.026));
  const room = (tall * wide) / high;
  for (const [index, item] of list.entries()) {
    const [name = "stand", step = "0", inches = "78", pounds = "198", cut = "loose", skin = "9a6440", jersey = "c8102e", trim = "171717", face = "", hand = "R", gear = ""] = item.split(":");
    const look: Look = { id: face, height: Number(inches) * 2.54, weight: Number(pounds) * 0.4536, source: "profile", hand: hand === "L" ? "L" : "R", cut: cut as Cut, style: "slasher", gear: gear ? (gear.split("+") as Gear[]) : [] };
    const bones = moves.bonesFor(look);
    const move = moves.move(name as MoveName, { rim: [0.9, 3.05, 0], hand: look.hand, seed: 0.4 });
    const rig: Rig = move.pose(Number(step), bones);
    const paint: Paint = { skin: `#${skin}`, jersey: `#${jersey}`, trim: `#${trim}`, piping: "#f4e9d0", code: "CHI" };
    const figure = factory.figure(look, bones, paint, "hero");
    const picture = figure.print(rig);
    const x = (room * (index + 0.5)) / list.length;
    const held = rig.ball;
    const ballBehind = held && held.at[2] < 0;
    if (held && ballBehind) proof.ball(x + held.at[0], held.at[1], BALL_RADIUS, held.turn);
    proof.figure(renderer, picture, x, 0, news, index + 1);
    if (held && !ballBehind) proof.ball(x + held.at[0], held.at[1], BALL_RADIUS, held.turn);
    if (face) await proof.head(`${faces}${face}.webp`, [x + rig.at.head[0], rig.at.head[1]], picture.anchors.neck.angle, bones.head, HEAD_RISE, news);
  }
  proof.show(renderer, wide, high, tall, low);
  (window as unknown as { __ready: boolean }).__ready = true;
}
void run();
