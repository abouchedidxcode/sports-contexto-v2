import { PerspectiveCamera, WebGLRenderer } from "three";
import type { Look, MoveName, Paint, Rig, Side } from "../../contract";
import { readLooks, cutFor } from "../../looks";
import { BALL_RADIUS, createMoves } from "../../moves";
import { cook } from "../../moves/recipe";
import { costumeOf } from "../../set/costumes";
import { restShot } from "../../director/shots";
import { viewFor } from "../../engine/framing";
import { createFigureFactory } from "../factory";
import { DRAWN } from "./poses";
import { Proof, type Face } from "./proof";

/**
 * Contest sheets. people=id:pose:step:x:floor,... news=0|1 tall=metres low=metres pitch=metres detail=hero|court|small. The page that opens this puts the rows
 * of looks.json and faces.json for the people into `window.__people`, so nothing here knows who anybody is.
 */
interface Given { looks: unknown[]; faces: Record<string, Face>; folder: string }
const given = (window as unknown as { __people: Given }).__people;
const query = new URLSearchParams(location.search);
const number = (name: string, spare: number): number => Number(query.get(name) ?? spare);
const canvas = document.querySelector("canvas") as HTMLCanvasElement;
const wide = number("w", 2800);
const high = number("h", 1400);
const renderer = new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(wide, high, false);
canvas.style.width = "100vw";
const moves = createMoves();
const factory = createFigureFactory({ renderer, quality: "high", random: () => 0.5 });
const looks = readLooks(given.looks);

/** The camera of the playing view, for a window of this many points. */
function playingEye(width: number, height: number): PerspectiveCamera {
  const frame = { width, height, top: number("top", 104), right: 0, bottom: number("bottom", 150), left: 0, keyboard: false };
  const shot = restShot(frame);
  const { distance, shiftX, shiftY } = viewFor(shot, frame, { distance: 0, shiftX: 0, shiftY: 0 });
  const [pitch, yaw] = [(shot.pitch * Math.PI) / 180, (shot.yaw * Math.PI) / 180];
  const camera = new PerspectiveCamera(shot.lens, width / height, 0.1, 200);
  const [x, y, z] = shot.target;
  camera.position.set(x + Math.sin(yaw) * Math.cos(pitch) * distance, y + Math.sin(pitch) * distance, z + Math.cos(yaw) * Math.cos(pitch) * distance);
  camera.lookAt(x, y, z);
  camera.setViewOffset(width, height, shiftX, shiftY, width, height);
  camera.updateMatrixWorld();
  return camera;
}

async function run(): Promise<void> {
  const proof = new Proof(number("pitch", 0.022));
  const tall = number("tall", 3.2);
  const news = number("news", 0);
  const room = (tall * wide) / high;
  const people = (query.get("people") ?? "").split(",").filter(Boolean);
  for (const [index, person] of people.entries()) {
    const [id = "", pose = "stand", step = "0", place = "", floor = "0", depth = "0"] = person.split(":");
    proof.z = Number(depth);
    const costume = costumeOf(id);
    if (!costume) continue;
    const base = looks.of({ id, group: "F" } as Parameters<typeof looks.of>[0]);
    const look: Look = { ...base, cut: cutFor(costume.season), gear: costume.gear };
    const bones = moves.bonesFor(look);
    const options = { rim: [1.1, 3.05, 0.2] as const, hand: look.hand, seed: 0.4 };
    const recipe = pose.startsWith("@") ? undefined : DRAWN[pose];
    const move = recipe ? cook(recipe, options) : moves.move(pose.replace("@", "") as MoveName, options);
    const rig: Rig = move.pose(Number(step), bones);
    const face = given.faces[id];
    const paint: Paint = { skin: face ? Proof.skinOf(face) : null, jersey: costume.jersey, trim: costume.trim, piping: costume.piping, code: costume.team };
    const figure = factory.figure(look, bones, paint, (query.get("detail") ?? "hero") as "hero" | "court" | "small");
    const picture = figure.print(rig);
    const x = place === "" ? (room * (index + 0.5)) / people.length : Number(place);
    const y = Number(floor) + move.travel(Number(step), bones)[1];
    /* A ball in the hands is part of the drawing already. */
    const held = picture.ball ? null : rig.ball;
    /* A ball far behind the back lies under everybody. One in a hand lies on the figure with the fingers printed over it. */
    const behind = held !== null && held.at[2] < rig.at.chest[2] - (held.held ? 0.34 : 0.05);
    const over = (side: Side): boolean => held !== null && !behind && (held.held === side || held.held === "both") && held.at[2] - rig.at[`wrist${side}`][2] < 0.3;
    const ball = (): void => { if (held) proof.ball(x + held.at[0], y + held.at[1], BALL_RADIUS, held.turn); };
    const neck = [x + rig.at.head[0], y + rig.at.head[1]] as const;
    const photo = face ? await proof.face(`${given.folder}${id}.webp`, face, neck, picture.anchors.neck.angle, news) : null;
    photo?.border();
    if (behind) ball();
    const print = proof.figure(renderer, picture, x, y, news, index + 1);
    if (held?.held && !behind) { ball(); print((["L", "R"] as const).filter(over)); }
    photo?.print();
    if (!held?.held && !behind) ball();
    figure.dispose();
  }
  const points = number("points", 0);
  const eye = points > 0 ? playingEye(points, (points * high) / wide) : undefined;
  if (eye) {
    const [feet, hair] = [0, 2.35].map((y) => eye.position.clone().set(0, y, 0.95).project(eye).y);
    (window as unknown as { __note: unknown }).__note = { playerPixels: (((hair ?? 0) - (feet ?? 0)) / 2) * ((points * high) / wide) };
  }
  proof.show(renderer, wide, high, tall, number("low", -0.2), eye);
  (window as unknown as { __ready: boolean }).__ready = true;
}
void run();
