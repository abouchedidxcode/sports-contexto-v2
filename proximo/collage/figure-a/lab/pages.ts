import type { WebGLRenderer } from "three";
import type { FigurePicture, MoveName, Rig, StageFrame, Vec3 } from "../../contract";
import { lensFor } from "../../cast/seats/lens";
import { restShot } from "../../director/shots";
import { Bench, PrintedFigure, type Detail, type Size } from "../figure";
import { Printer } from "../print/printer";
import { attitude } from "./attitudes";
import { hold, invite, type Guest } from "./company";
import { Sheet } from "./sheet";

export const SEVEN = ["kareem-abdul-jabbar", "bob-mcadoo", "michael-jordan", "vince-carter", "tracy-mcgrady", "dikembe-mutombo", "yao-ming"] as const;

interface Drawn { guest: Guest; rig: Rig; travel: Vec3; picture: FigurePicture; figure: PrintedFigure; low: Float32Array; high: Float32Array }
const SIZES: Record<Detail, Size> = { hero: [1024, 1280, 1.5], court: [512, 640, 1.75], small: [224, 280, 2] };
const BINS = 90; const BIN = 0.06;
/** Cream borders may lie on each other by this much, metres. */
const TOUCH = 0.1;

/** Prints somebody and measures how far cut-out and head reach to both sides of the feet, slice by slice, in metres. */
function draw(printer: Printer, bench: Bench, guest: Guest, rig: Rig, travel: Vec3, detail: Detail): Drawn {
  const figure = new PrintedFigure(printer, bench, guest.look, guest.bones, guest.paint, SIZES[detail]);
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

/** Pushes people together until their cut-outs touch, makes everybody as large as the page allows and shares what is left as gaps. */
function row(page: Sheet, people: readonly Drawn[], most: number, floor: number, news: number, heads: boolean): void {
  const places = [0];
  for (let i = 1; i < people.length; i++) {
    const a = people[i - 1] as Drawn; const b = people[i] as Drawn; let apart = -9;
    for (let bin = 0; bin < BINS; bin++) for (let near = Math.max(0, bin - 1); near <= Math.min(BINS - 1, bin + 1); near++) if ((a.high[bin] as number) > -9 && (b.low[near] as number) < 9) apart = Math.max(apart, (a.high[bin] as number) - (b.low[near] as number));
    places.push((places[i - 1] as number) + apart - TOUCH);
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

const listed = (query: URLSearchParams): string[] => query.get("only")?.split(",") ?? [...SEVEN];

/** Everybody next to each other, one floor, one scale. */
export async function seven(renderer: WebGLRenderer, wide: number, tall: number, query: URLSearchParams): Promise<void> {
  const guests = await invite(listed(query));
  const page = new Sheet(renderer, wide, tall);
  const printer = new Printer(renderer, 2); const bench = new Bench(printer);
  const scale = Number(query.get("scale") ?? (tall * 0.76) / 2.5);
  const people = guests.map((guest) => draw(printer, bench, guest, attitude(guest.look.id, guest.bones) ?? hold(guest, guest.stance, 0.3).rig, [0, 0, 0], (query.get("detail") ?? "hero") as Detail));
  row(page, people, scale, tall * 0.075, query.get("news") === "1" ? 1 : 0, query.get("heads") !== "0");
}

/** Which drawing of the finish is the one on the poster. */
const POSTER: Partial<Record<MoveName, "slam" | "release" | "contact">> = { dunk: "slam", slam: "slam", windmill: "slam", tomahawk: "slam", hook: "release", jumper: "release", block: "contact" };

export async function action(renderer: WebGLRenderer, wide: number, tall: number, query: URLSearchParams): Promise<void> {
  const guests = await invite(listed(query));
  const page = new Sheet(renderer, wide, tall);
  const printer = new Printer(renderer, 2); const bench = new Bench(printer);
  const back = (query.get("back") ?? "0,0,2,4,3,0,1").split(",").map(Number);
  const people = guests.map((guest, i) => {
    const name = (query.get("move") as MoveName | null) ?? guest.finish;
    const { rig, travel } = hold(guest, name, "beat", { seed: 0.3 }, POSTER[name] ?? "release", -(back[i] ?? 0));
    return draw(printer, bench, guest, rig, [0, i % 2 ? Math.min(travel[1], 0.1) : 1.35 + Math.min(travel[1], 0.3), 0], "hero");
  });
  row(page, people, Number(query.get("scale") ?? (tall * 0.76) / 2.5), tall * 0.05, query.get("news") === "1" ? 1 : 0, true);
}

/** One move in held drawings, from the first step to the landing. */
export async function strip(renderer: WebGLRenderer, wide: number, tall: number, query: URLSearchParams): Promise<void> {
  const [guest] = await invite([query.get("who") ?? "vince-carter"]);
  if (!guest) return;
  const page = new Sheet(renderer, wide, tall);
  const printer = new Printer(renderer, 2); const bench = new Bench(printer);
  const name = (query.get("move") ?? "windmill") as MoveName; const amount = Number(query.get("n") ?? 16);
  const people = Array.from({ length: amount }, (_, i) => { const { rig, travel } = hold(guest, name, i / (amount - 1), { seed: 0.3 }); return draw(printer, bench, guest, rig, travel, "court"); });
  row(page, people, Number(query.get("scale") ?? tall / 4.9), tall * 0.07, query.get("news") === "1" ? 1 : 0, true);
}

/** Places on the court for the playing view: x, z. Close guesses near the hoop, cold ones towards half court. */
const SPOTS = [[-1.15, 2.1], [1.2, 2.9], [-0.35, 4.0], [1.5, 5.4], [-1.5, 5.9], [0.45, 7.3], [-0.9, 9.0]] as const;

/** The seven as they stand on the court on a phone, at the size of the game. */
export async function phone(renderer: WebGLRenderer, wide: number, tall: number, query: URLSearchParams): Promise<void> {
  const guests = await invite(listed(query));
  const page = new Sheet(renderer, wide, tall);
  const printer = new Printer(renderer, Number(query.get("mesh") ?? 1)); const bench = new Bench(printer);
  const ratio = wide / 390;
  const frame: StageFrame = { width: 390, height: 844, top: 58, right: 0, bottom: 150, left: 0, keyboard: false };
  const lens = lensFor(restShot(frame), frame);
  const order = (query.get("order") ?? "3,0,5,1,2,4,6").split(",").map(Number);
  SPOTS.forEach(([x, z], i) => {
    const guest = guests[order[i] ?? i];
    if (!guest) return;
    const rig = attitude(guest.look.id, guest.bones) ?? hold(guest, guest.stance, 0.3).rig;
    const one = draw(printer, bench, guest, rig, [0, 0, 0], (query.get("detail") ?? "court") as Detail);
    const seen = lens.see(x, 0, z);
    const place = { x: seen.x * ratio, y: tall - seen.y * ratio, scale: seen.scale * ratio, news: query.get("news") === "0" ? 0 : 1, seed: i + 1, dot: 0.0185 };
    page.lay(one.picture, place); page.pin(one.picture, rig, guest.head, place);
    one.figure.dispose();
  });
}
