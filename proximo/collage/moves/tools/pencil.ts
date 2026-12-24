import { HEAD_RISE, FOOT, girthOf } from "../bones";
import { add, qRotate, reach, v3, type V3 } from "../math";
import { RIM_HEIGHT, RIM_RADIUS, type Quat, type Rig, type Vec3 } from "../../contract";

/** A quick pencil drawing of a rig as SVG: blue is the player's left side, orange the right one. For looking at moves without a browser. */

interface Stroke { z: number; svg: string }
type Flat = readonly [number, number];
const LEFT = "#3d7fd6";
const RIGHT = "#ef7d2d";
const DARK = "#1b1a19";

/** Outline around circles: the smallest shape that holds them all. */
function hull(circles: readonly (readonly [number, number, number])[]): string {
  const points: Flat[] = circles.flatMap(([x, y, r]) => Array.from({ length: 14 }, (_, i): Flat => [x + r * Math.cos((i / 14) * 2 * Math.PI), y + r * Math.sin((i / 14) * 2 * Math.PI)]));
  points.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o: Flat, a: Flat, b: Flat): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: Flat[]): Flat[] => {
    const out: Flat[] = [];
    for (const point of list) { while (out.length > 1 && turn(out[out.length - 2] as Flat, out[out.length - 1] as Flat, point) <= 0) out.pop(); out.push(point); }
    return out.slice(0, -1);
  };
  return [...half(points), ...half([...points].reverse())].map(([x, y]) => `${x.toFixed(4)},${(-y).toFixed(4)}`).join(" ");
}
const shape = (z: number, circles: readonly (readonly [number, number, number])[], fill: string, line = 0.022): Stroke => ({ z, svg: `<polygon points="${hull(circles)}" fill="${fill}" stroke="${DARK}" stroke-width="${line}" stroke-linejoin="round"/>` });
const limb = (a: Vec3, ra: number, b: Vec3, rb: number, fill: string): Stroke => shape((a[2] + b[2]) / 2, [[a[0], a[1], ra], [b[0], b[1], rb]], fill);

function hand(rig: Rig, side: "L" | "R", fill: string): Stroke[] {
  const wrist = side === "L" ? rig.at.wristL : rig.at.wristR;
  const turn: Quat = side === "L" ? rig.turn.wristL : rig.turn.wristR;
  const form = side === "L" ? rig.handL : rig.handR;
  const { hand: long } = rig.bones;
  const inward = side === "L" ? -1 : 1;
  const point = (down: number, front: number, palm: number): V3 => add(wrist, qRotate(turn, v3(inward * palm * long, -down * long, front * long), v3()), v3());
  const palmLooks = qRotate(turn, v3(inward, 0, 0), v3())[2];
  const skin = palmLooks > 0 ? "#ffe9cf" : fill;
  const [middle, bend] = [point(0.45, 0, 0), form === "fist" ? 0.02 : form === "grip" ? 0.12 : form === "hold" || form === "palm" ? 0.6 : form === "relaxed" ? 0.72 : 1];
  const strokes = [shape(middle[2], [[wrist[0], wrist[1], long * 0.13], [point(0.48, 0.14, 0)[0], point(0.48, 0.14, 0)[1], long * 0.09], [point(0.48, -0.16, 0)[0], point(0.48, -0.16, 0)[1], long * 0.09]], skin, 0.016)];
  for (const [i, front] of [0.2, 0.07, -0.07, -0.2].entries()) {
    const root = point(0.5, front * 0.8, 0);
    const reachOut = form === "point" && i > 0 ? 0.08 : bend;
    const spread = form === "open" ? 1.7 : 1.05;
    const tip = point(0.5 + 0.46 * reachOut, front * spread, form === "fist" || form === "grip" ? 0.22 : (1 - reachOut) * 0.5);
    strokes.push({ ...limb(root, long * 0.06, tip, long * 0.05, skin), z: middle[2] + 0.001 * (palmLooks > 0 ? 1 : -1) });
  }
  strokes.push({ ...limb(point(0.14, 0.12, 0.05), long * 0.06, point(form === "fist" ? 0.42 : 0.42, form === "fist" ? 0.12 : 0.42, 0.15), long * 0.05, skin), z: middle[2] + 0.002 });
  return strokes.map((stroke) => ({ ...stroke, svg: stroke.svg.replace(/stroke-width="[^"]*"/, 'stroke-width="0.013"') }));
}

function foot(rig: Rig, side: "L" | "R", fill: string): Stroke[] {
  const [ankle, turn, toe, bend] = side === "L" ? [rig.at.ankleL, rig.turn.ankleL, rig.at.toeL, rig.turn.toeL] : [rig.at.ankleR, rig.turn.ankleR, rig.at.toeR, rig.turn.toeR];
  const { foot: long, ankle: high } = rig.bones;
  const from = (y: number, z: number): V3 => add(ankle, qRotate(turn, v3(0, y, z), v3()), v3());
  const heel = from(-high + long * 0.1, -FOOT.heel * long + long * 0.1);
  const tip = add(toe, qRotate(bend, v3(0, -high * 0.36 + long * 0.08, FOOT.toes * long - long * 0.1), v3()), v3());
  const wide = long * 0.17;
  return [
    shape((ankle[2] + toe[2]) / 2, [[ankle[0], ankle[1], long * 0.14], [heel[0], heel[1], long * 0.13], [toe[0], toe[1], wide * 0.95]], fill),
    shape(toe[2] + 0.02, [[toe[0], toe[1], wide * 0.95], [tip[0], tip[1], wide * 0.85]], fill),
  ];
}

/** The figure in metres, y already turned over for SVG. */
export function drawRig(rig: Rig, news = false): string {
  const { at, turn, bones } = rig;
  const girth = girthOf(bones);
  const [left, right, cloth, shorts] = news ? [DARK, DARK, DARK, DARK] : [LEFT, RIGHT, "#d9d2c5", "#8d8779"];
  const strokes: Stroke[] = [];
  const side = (joint: "waist" | "chest" | "hips", wide: number, up = 0): [V3, V3] => {
    const across = qRotate(turn[joint], v3(wide, 0, 0), v3());
    const middle = reach(at[joint], qRotate(turn[joint], v3(0, 1, 0), v3()), up, v3());
    return [add(middle, across, v3()), reach(middle, across, -1, v3())];
  };
  const [waistL, waistR] = side("waist", girth.waistWide * 0.72);
  const chestZ = (at.chest[2] + at.waist[2]) / 2;
  const circle = (point: Vec3, r: number): readonly [number, number, number] => [point[0], point[1], r];
  strokes.push(shape(chestZ, [circle(at.shoulderL, girth.shoulder * 0.8), circle(at.shoulderR, girth.shoulder * 0.8), circle(at.neck, girth.neck * 1.2), circle(waistL, girth.waistWide * 0.3), circle(waistR, girth.waistWide * 0.3)], cloth));
  strokes.push(shape(at.hips[2], [circle(waistL, girth.waistWide * 0.3), circle(waistR, girth.waistWide * 0.3), circle(at.hipL, girth.thigh * 1.1), circle(at.hipR, girth.thigh * 1.1)], shorts));
  strokes.push({ ...limb(at.neck, girth.neck * 1.1, at.head, girth.neck, "#f2dcc0"), z: chestZ + 0.05 });
  for (const [fill, shoulder, elbow, wrist, hip, knee, ankle, name] of [
    [left, at.shoulderL, at.elbowL, at.wristL, at.hipL, at.kneeL, at.ankleL, "L"], [right, at.shoulderR, at.elbowR, at.wristR, at.hipR, at.kneeR, at.ankleR, "R"],
  ] as const) {
    const cuff = v3(hip[0] + (knee[0] - hip[0]) * 0.62, hip[1] + (knee[1] - hip[1]) * 0.62, hip[2] + (knee[2] - hip[2]) * 0.62);
    strokes.push(limb(hip, girth.thigh, knee, girth.knee, fill), limb(knee, girth.knee, ankle, girth.ankle, fill));
    strokes.push({ ...limb(hip, girth.thigh * 1.15, cuff, girth.thigh * 1.25, shorts), z: (hip[2] + knee[2]) / 2 + 0.005 });
    strokes.push(limb(shoulder, girth.shoulder * 0.95, elbow, girth.upperArm * 0.8, fill), limb(elbow, girth.upperArm * 0.8, wrist, girth.wrist, fill), ...hand(rig, name, fill), ...foot(rig, name, news ? DARK : "#f7f3ea"));
  }
  if (rig.ball) {
    const [x, y, z] = rig.ball.at;
    const seam = Array.from({ length: 25 }, (_, i) => qRotate((rig.ball as NonNullable<Rig["ball"]>).turn, v3(0, 0.22 * Math.cos((i / 24) * 2 * Math.PI), 0.22 * Math.sin((i / 24) * 2 * Math.PI)), v3())).filter((point) => point[2] >= -0.02);
    strokes.push({ z, svg: `<circle cx="${x}" cy="${-y}" r="0.23" fill="${rig.ball.held ? "#c9642a" : "#e8a06b"}" stroke="${DARK}" stroke-width="0.022"/><polyline points="${seam.map((point) => `${(x + point[0]).toFixed(3)},${(-y - point[1]).toFixed(3)}`).join(" ")}" fill="none" stroke="${DARK}" stroke-width="0.012"/>` });
  }
  strokes.sort((a, b) => a.z - b.z);
  const up = qRotate(turn.head, v3(0, 1, 0), v3());
  const middle = reach(at.head, up, (HEAD_RISE - 0.5) * bones.head, v3());
  const tilt = (Math.atan2(up[0], up[1]) * 180) / Math.PI;
  const [w, h] = [bones.head * 0.36, bones.head * 0.48];
  const face = `<g transform="translate(${middle[0].toFixed(4)} ${(-middle[1]).toFixed(4)}) rotate(${tilt.toFixed(2)})"><ellipse rx="${w}" ry="${h}" fill="${news ? "#777" : "#f2dcc0"}" stroke="${DARK}" stroke-width="0.022"/><path d="M${-w * 0.45} ${-h * 0.08}h${w * 0.22}M${w * 0.23} ${-h * 0.08}h${w * 0.22}M${-w * 0.25} ${h * 0.45}h${w * 0.5}" stroke="${DARK}" stroke-width="0.02"/></g>`;
  return strokes.map((stroke) => stroke.svg).join("") + face;
}

export function drawHoop(rim: Vec3): string {
  const [x, y] = [rim[0], -rim[1]];
  const net = [-1, -0.5, 0, 0.5, 1].map((i) => `M${x + i * RIM_RADIUS} ${y}L${x + i * RIM_RADIUS * 0.6} ${y + 0.5}`).join("");
  return `<path d="${net}" stroke="#b9b2a4" stroke-width="0.012" fill="none"/><rect x="${x - 0.9}" y="${y - 1.02}" width="1.8" height="1.15" fill="none" stroke="#cfc8ba" stroke-width="0.02"/><ellipse cx="${x}" cy="${y}" rx="${RIM_RADIUS}" ry="0.035" fill="none" stroke="#e2401c" stroke-width="0.04"/>`;
}
export const RIM_LINE = RIM_HEIGHT;
