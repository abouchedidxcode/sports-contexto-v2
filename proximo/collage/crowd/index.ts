import { Color, ColorManagement, Group, Vector3 } from "three";
import type { CreateCrowd, Palette } from "../contract";
import { createFans } from "./fans";
import { createMind } from "./mind";
import { seatsOf } from "./seats";

export { rowUp } from "./fold";

/** A printed colour is used as picked, never converted to light first. */
function printed(css: string, into: Vector3): void {
  const colour = new Color().set(css);
  if (ColorManagement.enabled) colour.convertLinearToSRGB();
  into.set(colour.r, colour.g, colour.b);
}

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/** Fans in the stands the world builds (`collage/world/stands.ts`). The root stays at the origin, under the rim. */
export const createCrowd: CreateCrowd = (stage) => {
  const root = new Group();
  const uniforms = {
    uRise: { value: 1 }, uSpot1: { value: new Vector3() }, uSpot2: { value: new Vector3() }, uCream: { value: new Vector3() },
    uNews: { value: new Vector3() }, uInk: { value: new Vector3() }, uNight: { value: new Vector3() },
  };
  const mind = createMind(() => stage.random());
  const fans = createFans(uniforms, () => stage.random());
  root.add(fans.mesh);

  const paint = (palette: Palette): void => {
    printed(palette.spot1, uniforms.uSpot1.value);
    printed(palette.spot2, uniforms.uSpot2.value);
    printed(palette.cream, uniforms.uCream.value);
    printed(palette.news, uniforms.uNews.value);
    printed(palette.ink, uniforms.uInk.value);
    printed(palette.night, uniforms.uNight.value);
  };

  return {
    root,
    dress(palette, round) {
      paint(palette);
      const seats = seatsOf(round, stage.quality === "low" ? 0.85 : 1, stage.quality !== "low");
      mind.seat(seats);
      fans.seat(seats);
    },
    rise(share) {
      uniforms.uRise.value = Math.max(0, share);
      fans.mesh.visible = share > 0.002;
    },
    mood: (mood, power = 0.6) => mind.mood(mood, clamp01(power), stage.clock.now),
    heat: (level) => mind.heat(clamp01(level)),
    update(clock) {
      if (!clock.stepped || !root.visible || !fans.mesh.visible) return;
      mind.step(clock.now, clock.pose, stage.calm, fans.act);
      fans.show();
    },
    dispose() {
      root.removeFromParent();
      fans.dispose();
    },
  };
};
