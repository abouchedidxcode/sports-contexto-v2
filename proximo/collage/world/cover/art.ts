import { COVER_PALETTE, type Point } from "../../contract";
import { FREE_Z, SPINE_Z } from "../layout";
import { boxed, type Box, type Pen } from "../pen/pen";
import { blend } from "../print/colour";
import { dice } from "../print/dice";
import type { CoverPlan } from "./places";

const { spot1, spot2 } = COVER_PALETTE;
const INK = "#17120f";
const LIGHT = blend(spot1, "#ffc23d", 0.62);
const WOODS = ["#f0dfbb", "#e4cb9a", "#d9b98a", "#ead5ab", "#cfa873"] as const;

/** Rays of light behind everything, from the middle of the ball to the edges of the page. */
function sky(pen: Pen, page: Box, { ball }: CoverPlan): void {
  const dusk = (_: number, y: number): number => Math.max(0, 0.34 - (y - page.top) * 0.05);
  pen.fill([[page.left, page.top], [page.right, page.top], [page.right, page.bottom], [page.left, page.bottom]], { ink: spot1, shade: dusk });
  const count = 15;
  for (let i = 0; i < count; i++) {
    const [from, to] = [(i / count) * Math.PI * 2, ((i + 0.5) / count) * Math.PI * 2];
    const ray = boxed([[ball.x, ball.y], [ball.x + Math.cos(from) * 40, ball.y + Math.sin(from) * 40], [ball.x + Math.cos(to) * 40, ball.y + Math.sin(to) * 40]], page);
    if (ray.length > 2) pen.fill(ray, { ink: LIGHT, shade: dusk, lift: 0.004 });
  }
}

/** An enormous basketball in the second colour, ripped out of another page. */
function ball(pen: Pen, page: Box, { ball: { x, y, radius } }: CoverPlan): void {
  const rim = (size: number, sides = 72): Point[] => boxed(Array.from({ length: sides }, (_, i): Point => [x + Math.cos((i / sides) * Math.PI * 2) * size, y + Math.sin((i / sides) * Math.PI * 2) * size]), page);
  const far = (px: number, py: number): number => radius - Math.hypot(px - x, py - y);
  const along = (px: number, py: number): number => Math.atan2(py - y, px - x) * radius;
  const rings: Point[][] = [];
  const steps = [0, 0.55, 0.82, 1];
  for (let i = 1; i < steps.length; i++) for (let j = 0; j < 40; j++) {
    const at = (share: number, ring: number): Point => { const angle = (share / 40) * Math.PI * 2; const reach = (steps[ring] ?? 1) * (radius + 0.4); return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach]; };
    rings.push(boxed([at(j, i), at(j + 1, i), at(j + 1, i - 1), at(j, i - 1)], page));
  }
  const shade = (px: number, py: number): number => Math.min(0.62, Math.max(0, ((px - x) * 0.55 + (py - y) * 0.7) / radius) * 0.72);
  pen.fill(rim(radius + 0.05).map(([px, py]): Point => [px + 0.16, py + 0.2]), { stuff: "shadow", shade: 0.4, lift: 0.008 });
  for (const part of rings) if (part.length > 2) pen.fill(part, { ink: spot2, shade, lift: 0.014, rip: { far, along, width: 0.24, row: 3 } });
  const seam = (points: Point[]): void => {
    for (let i = 1; i < points.length; i++) {
      const piece = boxed([points[i - 1] as Point, points[i] as Point, points[i] as Point], page);
      if (piece.length > 1 && far(...(points[i] as Point)) > 0.28 && far(...(points[i - 1] as Point)) > 0.28) pen.line([points[i - 1] as Point, points[i] as Point], 0.15, { ink: INK, stuff: "ink", lift: 0.02 });
    }
  };
  const curve = (bend: number, turned: boolean): Point[] => Array.from({ length: 25 }, (_, i): Point => {
    const share = (i / 24) * 2 - 1;
    const [a, b] = [share * radius, bend * radius * (1 - share * share)];
    const tilt = 0.32;
    const [px, py] = turned ? [a, b] : [b, a];
    return [x + px * Math.cos(tilt) - py * Math.sin(tilt), y + px * Math.sin(tilt) + py * Math.cos(tilt)];
  });
  for (const line of [curve(0.12, false), curve(-0.14, true), curve(0.72, false), curve(-0.62, false)]) seam(line);
}

/** Boards that run toward the viewer, with a thick line and half a circle on them. */
function boards(pen: Pen, page: Box, { floor, links }: CoverPlan): void {
  const roll = dice(5);
  const area: Box = { ...page, top: floor - 0.6 };
  const vanish: Point = [0, floor - 17];
  const spread = (x: number, y: number): number => (x * (y - vanish[1])) / (page.bottom - vanish[1]);
  const far = (x: number, y: number): number => y - floor + x * 0.05;
  const rip = { far, along: (x: number): number => x, width: 0.26, row: 5 };
  pen.fill([[area.left, area.top], [area.right, area.top], [area.right, area.bottom], [area.left, area.bottom]], { stuff: "shadow", shade: 0.42, lift: 0.024, rip: { ...rip, far: (x, y) => far(x, y) + 0.2, width: 0.03 } });
  const reach = page.right * 1.75;
  const wide = 1.02;
  for (let x = -reach, i = 0; x < reach; x += wide, i++) {
    let y = area.top - roll() * 3;
    while (y < area.bottom) {
      const next = y + 3 + roll() * 3.4;
      const board = boxed([[spread(x, y), y], [spread(x + wide, y), y], [spread(x + wide, next), next], [spread(x, next), next]], area);
      if (board.length > 2) {
        pen.fill(board, { ink: WOODS[Math.floor(roll() * WOODS.length)] ?? WOODS[0], lift: 0.03, rip });
        pen.line(boxed([[spread(x, y), y], [spread(x, next), next], [spread(x, next), next]], area).slice(0, 2), 0.035, { ink: "#8a6a42", stuff: "ink", lift: 0.033, rip: { ...rip, width: 0.001 } });
      }
      y = next;
    }
  }
  const feet = Math.max(...links.map(({ y }) => y));
  const ring = Array.from({ length: 41 }, (_, i): Point => [Math.cos((i / 40) * Math.PI) * page.right * 0.52, feet + 0.62 + Math.sin((i / 40) * Math.PI) * page.right * 0.34]);
  pen.line([[page.left, feet + 0.62], [page.right, feet + 0.62]], 0.15, { ink: INK, stuff: "ink", lift: 0.036 }).line(ring, 0.15, { ink: INK, stuff: "ink", lift: 0.036 });
}

/** Everything that is printed on the front of the magazine. */
export function drawArt(pen: Pen, plan: CoverPlan): void {
  const page: Box = { left: -plan.half, right: plan.half, top: SPINE_Z, bottom: FREE_Z };
  sky(pen, page, plan);
  ball(pen, page, plan);
  boards(pen, page, plan);
  pen.sheet({ ...page, top: page.bottom - 3 }, [page.left, page.bottom - 1.7], [page.right, page.bottom - 2.3], { ink: spot2, lift: 0.045, row: 7 });
  pen.sheet({ ...page, top: page.bottom - 2 }, [page.left, page.bottom - 1.0], [page.right, page.bottom - 0.7], { ink: spot1, lift: 0.055, row: 9 });

  /* The binding: black tape along the far edge, held by three staples. */
  pen.sheet({ ...page, bottom: page.top + 1.4 }, [page.right, page.top + 0.72], [page.left, page.top + 0.78], { stuff: "black", lift: 0.06, row: 12, width: 0.09 });
  for (const x of [-0.6, 0, 0.6]) {
    const [cx, cy] = [x * plan.half, page.top + 0.4];
    pen.line([[cx - 0.36, cy + 0.05], [cx + 0.38, cy + 0.03]], 0.09, { stuff: "shadow", shade: 0.8, lift: 0.07 }).line([[cx - 0.36, cy], [cx + 0.36, cy - 0.02]], 0.06, { ink: "#c9c4ba", lift: 0.09 });
  }
}
