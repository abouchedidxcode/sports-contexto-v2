import { describe, expect, it } from "vitest";
import type { Point } from "../../contract";
import { createMoves } from "../../moves";
import { PATTERNS } from "../cloth/tailor";
import { poseBody } from "../solid/body";
import { traceBody } from "./outline";
import { Scissors, type CutOut } from "./scissors";

const BORDER = 0.08;

/** Is this place, in metres, on the paper that was cut out? */
function onPaper(cut: CutOut, x: number, y: number): boolean {
  const place: Point = [(x - cut.left) / cut.width, 1 - (y - cut.bottom) / cut.height];
  const within = (loop: readonly Point[]): boolean => {
    let inside = false;
    for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
      const [ax, ay] = loop[i] as Point;
      const [bx, by] = loop[j] as Point;
      if (ay > place[1] !== by > place[1] && place[0] < ((bx - ax) * (place[1] - ay)) / (by - ay) + ax) inside = !inside;
    }
    return inside;
  };
  return within(cut.shape.outline) && !(cut.shape.holes ?? []).some(within);
}

/** Two legs that hang from one hip, `gap` metres of air between them. */
function trousers(gap: number): CutOut {
  const scissors = new Scissors();
  const away = gap / 2 + 0.1;
  scissors.add([-away, 1, 0], [away, 1, 0], 0.1, 0.1);
  for (const side of [-1, 1]) scissors.add([side * away, 1, 0], [side * away, 0, 0], 0.1, 0.1);
  return scissors.cut(BORDER, BORDER * 0.2);
}

describe("scissors", () => {
  it("leave paper all around the drawing", () => {
    const cut = trousers(0.4);
    for (const [x, y] of [[-0.42, 0.5], [0.42, 0.5], [0, 1.12], [-0.3, -0.12]] as const) expect(onPaper(cut, x, y)).toBe(true);
    expect(onPaper(cut, -0.62, 0.5)).toBe(false);
  });

  it("go into a wide gap and cut close there", () => {
    const cut = trousers(0.4);
    expect(onPaper(cut, 0, 0.4)).toBe(false);
    expect(onPaper(cut, 0.14, 0.4)).toBe(false);
  });

  it("leave a gap closed that is too narrow for the blades", () => {
    expect(onPaper(trousers(0.06), 0, 0.4)).toBe(true);
  });

  it("cut a window under an arm on the hip", () => {
    const scissors = new Scissors();
    const corners = [[0, 0, 0], [0, 0.8, 0], [0.6, 0.4, 0]] as const;
    corners.forEach((from, index) => scissors.add(from, corners[(index + 1) % 3] as (typeof corners)[number], 0.06, 0.06));
    const cut = scissors.cut(BORDER, BORDER * 0.2);
    expect(cut.shape.holes).toHaveLength(1);
    expect(onPaper(cut, 0.2, 0.4)).toBe(false);
  });

  it("never cut into a player, whatever the move", () => {
    const { stranger, move } = createMoves();
    const scissors = new Scissors();
    for (const name of ["stand", "dribble", "jumper", "hook", "dunk", "windmill", "block"] as const) {
      const drawings = move(name, { rim: [1.1, 3.05, 0.2], hand: "R", seed: 0.4 });
      for (let step = 0; step < 24; step += 3) {
        const body = poseBody(drawings.pose(step, stranger));
        scissors.clear();
        traceBody(scissors, body, PATTERNS.loose, 0.3);
        const cut = scissors.cut(BORDER, BORDER * 0.2);
        const joints = [body.trunk.chest.at, body.trunk.hips.at, ...body.arms.flatMap((arm) => [arm.lower.at, arm.hand.at]), ...body.legs.flatMap((leg) => [leg.lower.at, leg.foot.at])];
        for (const [x, y] of joints) expect(onPaper(cut, x, y), `${name} ${step}`).toBe(true);
        for (const [x, y] of cut.shape.outline) expect(Math.min(x, y, 1 - x, 1 - y)).toBeGreaterThanOrEqual(0);
      }
    }
  });
});
