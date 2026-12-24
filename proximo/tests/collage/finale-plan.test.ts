import { describe, expect, it } from "vitest";
import { statureFor, type StageFrame } from "@/collage/contract";
import { lensOf } from "@/collage/cast/team/lens";
import { hidden, planPhoto, portraits, shotOf, type Sitter } from "@/collage/cast/team/plan";
import { coveredByTheEnd } from "@/app/collage/lab/finale/window";

const HEIGHTS = { giants: [218, 206, 198, 198, 203, 218, 229], mixed: [201, 188, 206, 193, 216, 193, 208], guards: [211, 183, 196, 211, 188, 198, 183] } as const;
const WINDOWS = [[390, 844], [360, 640], [844, 390], [768, 1024], [1440, 900]] as const;
const AT = [0, 0, 3.4] as const;
const people = (heights: readonly number[]): Sitter[] => heights.map((height) => ({ tall: statureFor(height), kneels: 0.3 * statureFor(height) }));
const windowOf = (width: number, height: number): StageFrame => ({ width, height, keyboard: false, ...coveredByTheEnd(width, height) });

describe("who stands where in the team photo", () => {
  for (const [name, heights] of Object.entries(HEIGHTS)) for (const [width, height] of WINDOWS) {
    it(`shows seven whole faces: ${name} in ${width}x${height}`, () => {
      const frame = windowOf(width, height);
      const sitters = people(heights);
      const plan = planPhoto(sitters, frame, AT);
      const faces = portraits(sitters, plan.seats, lensOf(shotOf(sitters, plan.seats, frame, AT), frame), AT);
      expect(hidden(faces, frame)).toBeLessThan(0.02);
      if (process.env["SHOW"]) process.stdout.write(`${name} ${width}x${height} ${plan.name} face ${plan.face.toFixed(0)}\n`);
      for (const { face } of faces) {
        expect(face.left).toBeGreaterThan(0);
        expect(face.right).toBeLessThan(width - frame.right);
        expect(face.top).toBeGreaterThan(0);
        expect(face.bottom).toBeLessThan(height - frame.bottom);
      }
    });
  }
});
