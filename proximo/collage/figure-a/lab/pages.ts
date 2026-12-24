import type { WebGLRenderer } from "three";
import type { FigurePicture, MoveName, Rig, StageFrame, Vec3 } from "../../contract";
import { lensFor } from "../../cast/seats/lens";
import { restShot } from "../../director/shots";
import { MESH, SIZES } from "../factory";
import { Bench, PrintedFigure, type Detail } from "../figure";
import { Skeleton } from "../body/skeleton";
import { Printer } from "../print/printer";
import { attitude } from "./attitudes";
import { hold, invite, MOVES, type Guest } from "./company";
import { Sheet } from "./sheet";

interface Drawn { guest: Guest; rig: Rig; travel: Vec3; picture: FigurePicture; figure: PrintedFigure; low: Float32Array; high: Float32Array }
const BINS = 90; const BIN = 0.06;

/** Prints somebody and measures how far cut-out and head reach to both sides of the feet, slice by slice, in metres. */
function draw(printer: Printer, bench: Bench, guest: Guest, rig: Rig, travel: Vec3, detail: Detail): Drawn {
  const figure = new PrintedFigure(printer, bench, guest.look, guest.bones, guest.paint, SIZES.high[detail]);
  const picture = figure.print(rig);
  const low = new Float32Array(BINS).fill(9); const high = new Float32Array(BINS).fill(-9);
  const edge = (points: readonly (readonly [number, number])[]): void => points.forEach((to, i) => {
    const from = points[(i + points.length - 1) % points.length] as readonly [number, number];
    for (let k = 0; k <= 12; k++) {
      const x = from[0] + ((to[0] - from[0]) * k) / 12; const y = from[1] + ((to[1] - from[1]) * k) / 12 + travel[1];
      const bin = Math.min(BINS - 1, Math.max(0, Math.floor(y / BIN)));
      low[bin] = Math.min(low[bin] as number, x); high[bin] = Math.max(high[bin] as number, x);
    }
  });
  edge(picture.shape.outline.map(([x, y]) => [(x - picture.origin[0]) * picture.width, (picture.origin[1] - y) * picture.height] as const));
  const { neck } = picture.anchors; const nx = (neck.at[0] - picture.origin[0]) * picture.width; const ny = (picture.origin[1] - neck.at[1]) * picture.height;
  edge(guest.head.shape.outline.map(([x, y]) => [nx + (x - guest.head.pin[0]) * guest.head.height * guest.head.shape.aspect, ny - guest.head.reach + (guest.head.pin[1] - y) * guest.head.height] as const));
  return { guest, rig, travel, picture, figure, low, high };
}

/** How far neighbours lie on each other: one number for all, or one for every gap. */
const touches = (query: URLSearchParams, usual: number): number[] => query.get("touch")?.split(",").map(Number) ?? [usual];

/** Pushes people together until their cut-outs lie on each other by `touch` metres, makes everybody as large as the page allows and shares what is left as gaps. */
function row(page: Sheet, people: readonly Drawn[], most: number, floor: number, news: number, heads: boolean, touch: readonly number[] = [0.13]): void {
  const places = [0];
  for (let i = 1; i < people.length; i++) {
    const a = people[i - 1] as Drawn; const b = people[i] as Drawn; let apart = -9;
    for (let bin = 0; bin < BINS; bin++) for (let near = Math.max(0, bin - 1); near <= Math.min(BINS - 1, bin + 1); near++) if ((a.high[bin] as number) > -9 && (b.low[near] as number) < 9) apart = Math.max(apart, (a.high[bin] as number) - (b.low[near] as number));
    places.push((places[i - 1] as number) + apart - (touch[i - 1] ?? (touch[0] as number)));
  }
  const first = Math.min(...(people[0] as Drawn).low); const last = (places[places.length - 1] as number) + Math.max(...(people[people.length - 1] as Drawn).high);
  let top = 0;
  for (const one of people) one.high.forEach((value, bin) => { if (value > -9) top = Math.max(top, (bin + 1) * BIN); });
  const scale = Math.min(most, (page.width * 0.976) / (last - first), (page.height * 0.985 - floor) / top);
  const spare = page.width * 0.976 - (last - first) * scale; const gap = spare / (people.length - 1 || 1);
  /* The ones in the back first: whoever is odd stands behind. */
  people.map((one, i) => ({ one, i })).sort((a, b) => (b.i % 2) - (a.i % 2)).forEach(({ one, i }) => {
    const place = { x: page.width * 0.012 + ((places[i] as number) - first) * scale + gap * i, y: floor + one.travel[1] * scale, scale, news, seed: i + 1 };
    page.lay(one.picture, place);
    if (heads) page.pin(one.picture, one.rig, one.guest.head, place);
  });
  for (const one of people) one.figure.dispose();
}

/** Who stands on the page and how is asked for from outside. No list of people lives in a file the browser loads. */
const listed = (query: URLSearchParams): string[] => query.get("only")?.split(",") ?? [];
const standing = (query: URLSearchParams, guest: Guest, i: number): Rig => attitude(query.get("poses")?.split(",")[i] ?? "", guest.bones) ?? hold(guest, guest.stance, 0.3).rig;

/** Everybody next to each other, one floor, one scale. */
export async function seven(renderer: WebGLRenderer, wide: number, tall: number, query: URLSearchParams): Promise<void> {
  const guests = await invite(listed(query));
  const page = new Sheet(renderer, wide, tall);
  const printer = new Printer(renderer, MESH.hero); const bench = new Bench(printer);
  const scale = Number(query.get("scale") ?? (tall * 0.76) / 2.5);
  const people = guests.map((guest, i) => draw(printer, bench, guest, standing(query, guest, i), [0, 0, 0], (query.get("detail") ?? "hero") as Detail));
  row(page, people, scale, tall * 0.075, query.get("news") === "1" ? 1 : 0, query.get("heads") !== "0", touches(query, 0.13));
}

/** Everybody in the one drawing that stands for the way they score. */
export async function action(renderer: WebGLRenderer, wide: number, tall: number, query: URLSearchParams): Promise<void> {
  const guests = await invite(listed(query));
  const page = new Sheet(renderer, wide, tall);
  const printer = new Printer(renderer, MESH.hero); const bench = new Bench(printer);
  const later = (query.get("later") ?? "").split(",").map(Number);
  const people = guests.map((guest, i) => {
    const name = (query.get("move") as MoveName | null) ?? guest.finish;
    const { rig, travel } = hold(guest, name, "still", { seed: 0.3 }, later[i] ?? 0);
    /* Two rows, so they can fly over each other. Whoever stays on the floor belongs in the lower one. */
    const high = i % 2 === 0 && travel[1] > 0.12;
    return draw(printer, bench, guest, rig, [0, high ? 1.35 + Math.min(travel[1], 0.3) : Math.min(travel[1], 0.1), 0], "hero");
  });
  row(page, people, Number(query.get("scale") ?? (tall * 0.76) / 2.5), tall * 0.05, query.get("news") === "1" ? 1 : 0, true, touches(query, 0.02));
}

/** Shares of a move at which the body has changed by equal amounts, so no drawing looks like its neighbour. */
function evenly(guest: Guest, name: MoveName, amount: number): number[] {
  const skeleton = new Skeleton(); const { steps } = MOVES.move(name, { hand: guest.look.hand, seed: 0.3 });
  let before: number[] | null = null; const way: number[] = [];
  for (let step = 0; step < steps; step++) {
    const { rig, travel } = hold(guest, name, step / (steps - 1), { seed: 0.3 });
    skeleton.pose(rig);
    const now = [skeleton.left, skeleton.right].flatMap((limb) => [limb.wrist, limb.elbow, limb.knee, limb.ankle].flatMap((frame) => [frame.at[0] as number, (frame.at[1] as number) + travel[1] * 0.4, frame.at[2] as number]));
    const change = before ? Math.sqrt(now.reduce((sum, value, i) => sum + (value - ((before as number[])[i] as number)) ** 2, 0)) : 0;
    way.push((way[way.length - 1] ?? 0) + change); before = now;
  }
  const total = way[way.length - 1] as number;
  return Array.from({ length: amount }, (_, i) => Math.max(0, way.findIndex((value) => value >= (total * i) / (amount - 1) - 1e-6)) / (steps - 1));
}

/** One move in held drawings, from the first step to the landing. */
export async function strip(renderer: WebGLRenderer, wide: number, tall: number, query: URLSearchParams): Promise<void> {
  const [guest] = await invite(listed(query));
  if (!guest) return;
  const page = new Sheet(renderer, wide, tall);
  const printer = new Printer(renderer, MESH.court); const bench = new Bench(printer);
  const name = (query.get("move") ?? "windmill") as MoveName; const amount = Number(query.get("n") ?? 16);
  const people = evenly(guest, name, amount).map((share) => { const { rig, travel } = hold(guest, name, share, { seed: 0.3 }); return draw(printer, bench, guest, rig, travel, "court"); });
  row(page, people, Number(query.get("scale") ?? tall / 4.9), tall * 0.07, query.get("news") === "1" ? 1 : 0, true);
}

/** Places on the court for the playing view: x, z. Close guesses near the hoop, cold ones towards half court. */
const SPOTS = [[-1.95, 1.6], [2.05, 1.8], [0.1, 2.2], [-1.0, 5.5], [1.1, 5.8], [-1.35, 9.0], [0.75, 9.3]] as const;

/** The seven as they stand on the court on a phone, at the size of the game. */
export async function phone(renderer: WebGLRenderer, wide: number, tall: number, query: URLSearchParams): Promise<void> {
  const guests = await invite(listed(query));
  const page = new Sheet(renderer, wide, tall);
  const printer = new Printer(renderer, MESH.court); const bench = new Bench(printer);
  const ratio = wide / 390;
  const frame: StageFrame = { width: 390, height: 844, top: 58, right: 0, bottom: 150, left: 0, keyboard: false };
  const lens = lensFor(restShot(frame), frame);
  const order = (query.get("order") ?? "0,5,6,1,4,2,3").split(",").map(Number);
  SPOTS.forEach(([x, z], i) => {
    const guest = guests[order[i] ?? i];
    if (!guest) return;
    const rig = standing(query, guest, order[i] ?? i);
    const one = draw(printer, bench, guest, rig, [0, 0, 0], (query.get("detail") ?? "court") as Detail);
    const seen = lens.see(x, 0, z);
    const place = { x: seen.x * ratio, y: tall - seen.y * ratio, scale: seen.scale * ratio, news: query.get("news") === "0" ? 0 : 1, seed: i + 1, dot: 0.0185 };
    page.lay(one.picture, place); page.pin(one.picture, rig, guest.head, place);
    one.figure.dispose();
  });
}
