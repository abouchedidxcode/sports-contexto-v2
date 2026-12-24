import { stance } from "./bodies";
import type { Darkroom, Print, Shot } from "./darkroom";
import { CHIN_TO_CROWN, HEADS, headNumbers, type View } from "./heads";
import { POSES, type Pose, type PoseName } from "./poses";

/** Contact sheets, to see what the studio does without printing the whole crowd. */

export const HEAD_FRAME = [-0.95, -0.42, 1.9, 1.95] as const;

export function headShot(index: number, view: View, density: number, samples: number): Shot {
  const pixels = density * CHIN_TO_CROWN;
  return { frame: HEAD_FRAME, width: Math.round(HEAD_FRAME[2] * pixels), height: Math.round(HEAD_FRAME[3] * pixels), unit: 1 / CHIN_TO_CROWN, samples, numbers: headNumbers(index, view) };
}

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
  const sample = headShot(0, "court", options.density, 1);
  const cells = options.count * options.views.length;
  const rows = Math.ceil(cells / options.columns);
  const page = blankPage(sample.width * options.columns, sample.height * rows, options.dots > 0 ? 18 : 38);
  for (let i = 0; i < cells; i++) {
    const index = options.from + Math.floor(i / options.views.length);
    if (index >= HEADS.length) break;
    const print = room.expose("head", headShot(index, options.views[i % options.views.length] ?? "court", options.density, 3));
    paste(page, print, (i % options.columns) * sample.width, Math.floor(i / options.columns) * sample.height, options.dots);
  }
  return pictureOf(page);
}

export const BODY_FRAME = [-0.78, 0.31, 1.62, 1.51] as const;
/** The camera looks down a little, so what stands in front of the card lands lower on it. */
export const SLOPE = Math.tan((14 * Math.PI) / 180);

export function bodyShot(outfit: number, pose: PoseName, density: number, samples: number): Shot {
  return { frame: BODY_FRAME, width: Math.round(BODY_FRAME[2] * density), height: Math.round(BODY_FRAME[3] * density), unit: 1, samples, numbers: stance(outfit, pose).numbers };
}

/** Whole people: every cell is an outfit, a pose and a head. */
export function lookAtBodies(room: Darkroom, options: { cells: readonly (readonly [outfit: number, pose: PoseName, head: number])[]; density: number; columns: number; dots: number }): string {
  const [wide, high] = [Math.round(BODY_FRAME[2] * options.density), Math.round(BODY_FRAME[3] * options.density)];
  const page = blankPage(wide * options.columns, high * Math.ceil(options.cells.length / options.columns), options.dots > 0 ? 18 : 38);
  options.cells.forEach(([outfit, name, head], i) => {
    const pose: Pose = POSES[name];
    const { neck } = stance(outfit, name);
    const [left, top] = [(i % options.columns) * wide, Math.floor(i / options.columns) * high];
    const body = room.expose("body", bodyShot(outfit, name, options.density, 3));
    const face = room.expose("head", headShot(head, pose.head, options.density, 3));
    const pin = [(neck[0] - BODY_FRAME[0]) * options.density, high - (neck[1] - neck[2] * SLOPE - BODY_FRAME[1]) * options.density] as const;
    const scale = CHIN_TO_CROWN * options.density;
    const place = [Math.round(left + pin[0] + HEAD_FRAME[0] * scale), Math.round(top + pin[1] - face.height - HEAD_FRAME[1] * scale)] as const;
    if (pose.over) paste(page, face, place[0], place[1], options.dots);
    paste(page, body, left, top, options.dots);
    if (!pose.over) paste(page, face, place[0], place[1], options.dots);
  });
  return pictureOf(page);
}
