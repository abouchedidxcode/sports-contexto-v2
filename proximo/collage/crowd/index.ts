import { Color, ColorManagement, Group, Vector3 } from "three";
import type { CreateCrowd, Palette } from "../contract";
import { shadeOf } from "../world/print/shade";
import { createFans } from "./fans";
import { folkFor } from "./folk";
import { createGuests, keptFree } from "./guests";
import { createMind, type Hall } from "./mind";
import { borrowSheet } from "./print/sheet";
import { seatsOf } from "./seats";

export { rowUp } from "./fold";

/** A printed colour is used as picked, never converted to light first. */
function printed(css: string, into: Vector3): void {
  const colour = new Color().set(css);
  if (ColorManagement.enabled) colour.convertLinearToSRGB();
  into.set(colour.r, colour.g, colour.b);
}

/** Seconds of the shot clock that everybody claps down together, the same as the director's. */
const COUNTDOWN = 5;
const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/** Fans in the stands the world builds (`collage/world/stands.ts`). The root stays at the origin, under the rim. */
export const createCrowd: CreateCrowd = (stage) => {
  const root = new Group();
  const uniforms = {
    uRise: { value: 1 }, uSpot1: { value: new Vector3() }, uSpot2: { value: new Vector3() }, uCream: { value: new Vector3() }, uNews: { value: new Vector3() }, uPitch: { value: 0.052 },
  };
  const sheet = borrowSheet((error) => stage.report(error, "the crowd's sheet"));
  const shade = shadeOf(stage);
  const mind = createMind(() => stage.random());
  const guests = createGuests(() => stage.random());
  const fans = createFans(sheet, { ...shade.uniforms, ...uniforms }, shade.glsl);
  const hall: Hall = { now: 0, beat: 0, closing: 0, calm: stage.calm, flashedAt: -9 };
  let [share, fresh, level] = [1, false, 0];
  fans.mesh.visible = false;
  root.add(fans.mesh);
  void sheet.ready.then((loaded) => { if (loaded) { fresh = true; void stage.warm(root); } });

  /** The shot clock gives the hall its beat, two claps a second, and says when the last seconds begin. Without a clock the heat alone does. */
  const listen = (now: number): Hall => {
    const { secondsLeft, paused } = stage.mood;
    const ticks = secondsLeft !== null && !paused;
    hall.now = now;
    hall.calm = stage.calm;
    hall.beat = ticks ? 1 - ((secondsLeft * 2) % 1) : (now * 2) % 1;
    hall.closing = ticks ? clamp01(1 - secondsLeft / COUNTDOWN) : clamp01((level - 0.88) / 0.12);
    return hall;
  };

  return {
    root,
    dress(palette: Palette, round: number) {
      printed(palette.spot1, uniforms.uSpot1.value);
      printed(palette.spot2, uniforms.uSpot2.value);
      printed(palette.cream, uniforms.uCream.value);
      printed(palette.news, uniforms.uNews.value);
      const seats = seatsOf(round, stage.quality === "low" ? 0.85 : 1, stage.quality !== "low", keptFree(round));
      const folk = folkFor(round, seats);
      mind.seat(seats, folk, round);
      guests.seat(round);
      fans.seat(seats, folk, guests);
      fresh = true;
    },
    rise(value) {
      share = value;
      uniforms.uRise.value = Math.max(0, value);
      fans.mesh.visible = sheet.loaded && share > 0.002;
    },
    mood(mood, power = 0.6) {
      mind.mood(mood, clamp01(power), stage.clock.now);
      guests.mood(mood, clamp01(power), stage.clock.now);
    },
    heat(next) { level = clamp01(next); mind.heat(level); },
    poke(at) {
      mind.poke(at.x, at.y, at.z, stage.clock.now);
      guests.poke(at.x, at.y, stage.clock.now);
    },
    update(clock) {
      fans.mesh.visible = sheet.loaded && share > 0.002;
      if (!root.visible || !fans.mesh.visible || !(clock.stepped || fresh)) return;
      fresh = false;
      const heard = listen(clock.now);
      mind.step(heard, fans.show);
      guests.step(heard, level, fans.lay);
      fans.print();
    },
    restore() { sheet.restore(); shade.restore(); },
    dispose() {
      root.removeFromParent();
      fans.dispose();
      shade.dispose();
      sheet.release();
    },
  };
};
