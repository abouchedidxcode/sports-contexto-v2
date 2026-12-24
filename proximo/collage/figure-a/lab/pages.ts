import type { WebGLRenderer } from "three";
import type { FigurePicture, MoveName, Rig, Vec3 } from "../../contract";
import { Bench, PrintedFigure, type Detail } from "../figure";
import { Printer } from "../print/printer";
import { attitude } from "./attitudes";
import { hold, invite, type Guest } from "./company";
import { Sheet } from "./sheet";

export const SEVEN = ["kareem-abdul-jabbar", "bob-mcadoo", "michael-jordan", "vince-carter", "tracy-mcgrady", "dikembe-mutombo", "yao-ming"] as const;

interface Drawn { guest: Guest; rig: Rig; travel: Vec3; picture: FigurePicture; figure: PrintedFigure; left: number; right: number }

/** Prints somebody and measures how far the cut-out reaches to both sides of the feet, in metres. */
function draw(printer: Printer, bench: Bench, guest: Guest, rig: Rig, travel: Vec3, detail: Detail): Drawn {
  const figure = new PrintedFigure(printer, bench, guest.look, guest.bones, guest.paint, detail);
  const picture = figure.print(rig);
  let left = 0; let right = 0;
  for (const [x] of picture.shape.outline) { const away = (x - picture.origin[0]) * picture.width; left = Math.min(left, away); right = Math.max(right, away); }
  return { guest, rig, travel, picture, figure, left, right };
}

/** Lays people side by side with equal gaps between the cut-outs, standing on one line. */
function row(page: Sheet, people: readonly Drawn[], scale: number, floor: number, news: number, heads: boolean): void {
  const needed = people.reduce((sum, one) => sum + (one.right - one.left) * scale, 0);
  const gap = (page.width * 0.975 - needed) / (people.length - 1 || 1);
  let x = page.width * 0.0125;
  const places = people.map((one) => { const at = x - one.left * scale; x += (one.right - one.left) * scale + gap; return at; });
  /* The ones in the back first: whoever has the feet further in front covers the others. */
  people.map((one, i) => ({ one, i })).sort((a, b) => (a.i % 2) - (b.i % 2)).forEach(({ one, i }) => {
    const place = { x: places[i] as number, y: floor + one.travel[1] * scale, scale, news, seed: i + 1 };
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
    return draw(printer, bench, guest, rig, [0, Math.min(travel[1], 0.75), 0], "hero");
  });
  row(page, people, Number(query.get("scale") ?? (tall * 0.6) / 2.5), tall * 0.06, query.get("news") === "1" ? 1 : 0, true);
}

/** One move in held drawings, from the first step to the landing. */
export async function strip(renderer: WebGLRenderer, wide: number, tall: number, query: URLSearchParams): Promise<void> {
  const [guest] = await invite([query.get("who") ?? "vince-carter"]);
  if (!guest) return;
  const page = new Sheet(renderer, wide, tall);
  const printer = new Printer(renderer, 2); const bench = new Bench(printer);
  const name = (query.get("move") ?? "windmill") as MoveName; const amount = Number(query.get("n") ?? 16);
  const people = Array.from({ length: amount }, (_, i) => { const { rig, travel } = hold(guest, name, i / (amount - 1), { seed: 0.3 }); return draw(printer, bench, guest, rig, travel, "court"); });
  row(page, people, Number(query.get("scale") ?? tall / 3.9), tall * 0.07, query.get("news") === "1" ? 1 : 0, true);
}
