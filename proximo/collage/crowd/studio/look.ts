import { stance } from "./bodies";
import type { Darkroom, Numbers, Print, Shot } from "./darkroom";
import { GUESTS, lookOf, type Guest } from "./guests";
import { CHIN_TO_CROWN, HEADS, headNumbers, numbersOf, type View } from "./heads";
import { POSES, type Pose, type PoseName } from "./poses";
import { SHOWS, stanceOf, type Stance } from "./stance";

/** Contact sheets, to see what the studio does without printing the whole crowd. */

type Frame = readonly [left: number, bottom: number, width: number, height: number];
/** Room for a tall hat and a wide one. */
export const HEAD_FRAME: Frame = [-1.15, -0.42, 2.3, 2.5];
/** Somebody on a bench, and the parts of somebody seen from head to toe. */
export const BODY_FRAME: Frame = [-1, 0.31, 2, 1.55];
export const ABOVE_FRAME: Frame = [-1.1, -0.2, 2.2, 2.4];
export const BELOW_FRAME: Frame = [-0.6, -0.7, 1.2, 1.3];
export const THING_FRAME: Frame = [-0.65, -0.65, 1.3, 1.3];

const shot = (frame: Frame, density: number, unit: number, samples: number, numbers: Numbers): Shot => ({ frame, width: Math.round(frame[2] * density / unit), height: Math.round(frame[3] * density / unit), unit, samples, numbers });
/** Heads on the benches are a little large, so faces can be told apart from far away. Guests are near enough for real proportions. */
export const GUEST_HEAD = CHIN_TO_CROWN * 0.92;
export const headShot = (numbers: Numbers, density: number, samples: number, size = CHIN_TO_CROWN): Shot => shot(HEAD_FRAME, density, 1 / size, samples, numbers);
export const bodyShot = (frame: Frame, numbers: Numbers, density: number, samples: number): Shot => shot(frame, density, 1, samples, numbers);

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));
const ramp = (from: number, to: number, value: number): number => { const share = clamp01((value - from) / (to - from)); return share * share * (3 - 2 * share); };
const [INK, MIDDLE, PAPER] = [[17, 16, 20], [118, 108, 98], [226, 214, 194]] as const;

/** Pastes a print on a page. `dots` prints it the way the game does: a middle tone and a light one over black, both through one screen of that many pixels. */
export function paste(page: ImageData, print: Print, left: number, top: number, dots: number): void {
  for (let y = 0; y < print.height; y++) for (let x = 0; x < print.width; x++) {
    const from = ((print.height - 1 - y) * print.width + x) * 4;
    const [across, down] = [left + x, top + y];
    if (across < 0 || down < 0 || across >= page.width || down >= page.height) continue;
    const cover = (print.photo[from + 1] ?? 0) / 255;
    const tone = (print.photo[from] ?? 0) / 255;
    const to = (down * page.width + across) * 4;
    let [middle, light] = [0, 0];
    if (dots > 0) {
      const [u, v] = [(across + down) * 0.7071 / dots, (across - down) * 0.7071 / dots];
      const screen = 0.06 + 0.88 * (0.5 + 0.25 * (Math.cos(u * 2 * Math.PI) + Math.cos(v * 2 * Math.PI)));
      middle = ramp(-0.12, 0.12, ramp(0.1, 0.56, tone) - screen);
      light = ramp(-0.12, 0.12, ramp(0.46, 0.92, tone) - screen);
    }
    for (let i = 0; i < 3; i++) {
      const printed = (INK[i] ?? 0) + ((MIDDLE[i] ?? 0) - (INK[i] ?? 0)) * middle;
      const value = dots > 0 ? printed + ((PAPER[i] ?? 0) - printed) * light : tone * 255;
      page.data[to + i] = (page.data[to + i] ?? 0) * (1 - cover) + value * cover;
    }
    page.data[to + 3] = 255;
  }
}

export function blankPage(width: number, height: number, grey: number): ImageData {
  const page = new ImageData(width, height);
  for (let i = 0; i < page.data.length; i++) page.data[i] = i % 4 === 3 ? 255 : grey;
  return page;
}

export function pictureOf(page: ImageData): string {
  const canvas = document.createElement("canvas");
  canvas.width = page.width;
  canvas.height = page.height;
  canvas.getContext("2d")?.putImageData(page, 0, 0);
  return canvas.toDataURL("image/png");
}

export function lookAtHeads(room: Darkroom, options: { from: number; count: number; density: number; columns: number; dots: number; views: readonly View[] }): string {
  const sample = headShot(headNumbers(0, "court"), options.density, 1);
  const cells = options.count * options.views.length;
  const rows = Math.ceil(cells / options.columns);
  const page = blankPage(sample.width * options.columns, sample.height * rows, options.dots > 0 ? 18 : 38);
  for (let i = 0; i < cells; i++) {
    const index = options.from + Math.floor(i / options.views.length);
    if (index >= HEADS.length) break;
    const print = room.expose("head", headShot(headNumbers(index, options.views[i % options.views.length] ?? "court"), options.density, 3));
    paste(page, print, (i % options.columns) * sample.width, Math.floor(i / options.columns) * sample.height, options.dots);
  }
  return pictureOf(page);
}

/** The camera looks down a little, so what stands in front of the card lands lower on it. */
export const SLOPE = Math.tan((14 * Math.PI) / 180);
const HEAD_SEED = 100;

/** Pastes a print whose frame starts at `frame` so that the point (x, y) of the card lies at `origin` on the page. */
function lay(page: ImageData, print: Print, frame: Frame, unit: number, density: number, origin: readonly [number, number], at: readonly [number, number], dots: number): void {
  paste(page, print, Math.round(origin[0] + at[0] * density + frame[0] * unit * density), Math.round(origin[1] - at[1] * density - frame[1] * unit * density - print.height), dots);
}

const pinOf = ({ neck }: Stance): readonly [number, number] => [neck[0], neck[1] - neck[2] * SLOPE];

/** Whole people: every cell is an outfit, a pose and a head. */
export function lookAtBodies(room: Darkroom, options: { cells: readonly (readonly [outfit: number, pose: PoseName, head: number])[]; density: number; columns: number; dots: number }): string {
  const { density, columns, dots } = options;
  const [wide, high] = [Math.round(1.62 * density), Math.round(1.55 * density)];
  const page = blankPage(wide * columns, high * Math.ceil(options.cells.length / columns), dots > 0 ? 18 : 38);
  options.cells.forEach(([outfit, name, head], i) => {
    const pose: Pose = POSES[name];
    const stands = stance(outfit, name);
    const origin = [(i % columns) * wide + 0.8 * density, (Math.floor(i / columns) + 1) * high + 0.31 * density] as const;
    const body = room.expose("body", bodyShot(BODY_FRAME, stands.numbers, density, 3));
    const face = room.expose("head", headShot(headNumbers(head, pose.head), density, 3));
    if (pose.over) lay(page, face, HEAD_FRAME, CHIN_TO_CROWN, density, origin, pinOf(stands), dots);
    lay(page, body, BODY_FRAME, 1, density, origin, [0, 0], dots);
    if (!pose.over) lay(page, face, HEAD_FRAME, CHIN_TO_CROWN, density, origin, pinOf(stands), dots);
  });
  return pictureOf(page);
}

/** The numbers behind every picture of a guest. */
export function guestNumbers(guest: Guest): { above(name: string): Stance; below(leaps: boolean): Numbers; head(view: View): Numbers; thing(kind: string, i: number): Numbers } {
  const { outfit, trousers, stands } = guest;
  const pose = (name: string): Pose => { const found = guest.poses[name]; if (!found) throw new Error(`${guest.name} does not ${name}`); return found; };
  return {
    above: (name) => stanceOf(outfit, pose(name), { show: SHOWS.above, legs: stands, trousers, head: GUEST_HEAD / CHIN_TO_CROWN }),
    below: (leaps) => stanceOf(outfit, pose("ease"), { show: SHOWS.below, legs: leaps ? guest.leaps ?? stands : stands, trousers }).numbers,
    head: (view) => numbersOf(guest.head, HEAD_SEED + GUESTS.indexOf(guest), lookOf(guest, view), true),
    thing: (kind, i) => { const [prop, shape = 0] = guest.things?.[kind]?.[i] ?? ["none"]; return stanceOf(outfit, { ...pose("ease"), prop: [prop, 0, shape], lies: { at: [0, 0, 0], way: [0, 0, 1] } }, { show: SHOWS.thing }).numbers; },
  };
}

/** Guests in all their poses, put together the way the game does it. */
export function lookAtGuests(room: Darkroom, options: { names: readonly string[]; density: number; columns: number; dots: number }): string {
  const { density, columns, dots } = options;
  const cells = GUESTS.filter(({ name }) => options.names.includes(name)).flatMap((guest) => Object.keys(guest.poses).map((name) => ({ guest, name })));
  const [wide, high] = [Math.round(1.6 * density), Math.round(2.7 * density)];
  const page = blankPage(wide * columns, high * Math.ceil(cells.length / columns), dots > 0 ? 18 : 38);
  cells.forEach(({ guest, name }, i) => {
    const pose = guest.poses[name];
    if (!pose) return;
    const numbers = guestNumbers(guest);
    const stands = numbers.above(name);
    const origin = [(i % columns) * wide + 0.8 * density, (Math.floor(i / columns) + 1) * high - 0.63 * density] as const;
    const face = (): void => lay(page, room.expose("head", headShot(numbers.head(pose.head), density, 3, GUEST_HEAD)), HEAD_FRAME, GUEST_HEAD, density, origin, pinOf(stands), dots);
    lay(page, room.expose("body", bodyShot(BELOW_FRAME, numbers.below(name.startsWith("up")), density, 3)), BELOW_FRAME, 1, density, origin, [0, 0], dots);
    if (pose.over) face();
    lay(page, room.expose("body", bodyShot(ABOVE_FRAME, stands.numbers, density, 3)), ABOVE_FRAME, 1, density, origin, [0, 0], dots);
    if (!pose.over) face();
    const kind = Object.keys(guest.things ?? {})[0];
    if (pose.thing && kind) lay(page, room.expose("body", bodyShot(THING_FRAME, numbers.thing(kind, i % (guest.things?.[kind]?.length ?? 1)), density, 3)), THING_FRAME, 1, density, origin, [pose.thing[0], pose.thing[1] - pose.thing[2] * SLOPE], dots);
  });
  return pictureOf(page);
}
