import type { Raycaster } from "three";
import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { MYSTERY_Z, RIM_HEIGHT, type Cast, type Cue, type StageFrame, type World } from "@/collage/contract";
import { restShot } from "@/collage/director/shots";
import { DrivenClock } from "@/collage/engine/clock";
import { createMotions } from "@/collage/engine/motions";
import { createRig } from "@/collage/engine/rig";
import { silence } from "@/collage/engine/silence";
import { emptyCast, emptyWorld } from "@/collage/engine/still";
import { listenForTouches } from "@/collage/engine/touch";

const PHONE: StageFrame = { width: 390, height: 844, top: 73, right: 0, bottom: 291, left: 0, keyboard: false };

interface Finger { x: number; y: number; at: number; id?: number }
function table(who: string | null = null): { tap(from: Finger, to: Finger): Event; press(): Event; screenOf(point: Vector3): { x: number; y: number }; found: string[]; poked: Vector3[]; cues: Cue[]; asked: Raycaster[]; open: { now: boolean }; stop(): void } {
  const canvas = Object.assign(new EventTarget(), { getBoundingClientRect: () => ({ left: 0, top: 0, width: PHONE.width, height: PHONE.height }) }) as unknown as HTMLCanvasElement;
  const rig = createRig(createMotions(new DrivenClock()), { x: 0, y: 0, moving: false, dispose: () => undefined }, PHONE, true);
  rig.set(restShot(PHONE));
  rig.update(new DrivenClock());
  const [found, poked, cues, asked]: [string[], Vector3[], Cue[], Raycaster[]] = [[], [], [], []];
  const open = { now: true };
  const cast: Cast = { ...emptyCast(), poke: (ray) => { asked.push(ray); return who; } };
  const world: World = { ...emptyWorld(), poke: (at) => { poked.push(at.clone()); } };
  const stop = listenForTouches({ canvas, rig, cast, world, sound: { ...silence(), play: (cue) => { cues.push(cue); } }, open: () => open.now, wake: () => undefined, onGuess: (id) => { found.push(id); } });
  const send = (type: string, { x, y, at, id = 1 }: Finger): Event => {
    const event = new Event(type, { cancelable: true });
    for (const [name, value] of Object.entries({ clientX: x, clientY: y, timeStamp: at, pointerId: id, isPrimary: id === 1, button: 0 })) Object.defineProperty(event, name, { value });
    canvas.dispatchEvent(event);
    return event;
  };
  return { found, poked, cues, asked, open, stop, screenOf: (point) => rig.screenOf(point), press: () => send("mousedown", { x: 0, y: 0, at: 0 }), tap: (from, to) => { send("pointerdown", from); return send("pointerup", to); } };
}
const quick = ({ x, y }: { x: number; y: number }): [Finger, Finger] => [{ x, y, at: 1_000 }, { x: x + 2, y, at: 1_120 }];

describe("a finger on the court", () => {
  it("opens the line of the guess it touches, with one soft sound", () => {
    const { tap, found, poked, cues } = table("larry-bird");
    tap(...quick({ x: 200, y: 400 }));
    expect(found).toEqual(["larry-bird"]);
    expect(poked).toEqual([]);
    expect(cues).toHaveLength(1);
  });

  it("says nothing about the mystery player", () => {
    const { tap, found, asked } = table("mystery");
    tap(...quick({ x: 200, y: 250 }));
    expect(asked).toHaveLength(1);
    expect(found).toEqual([]);
  });

  it("finds the floor, the board and the people behind the baseline", () => {
    const { tap, poked, screenOf } = table();
    const spots = [new Vector3(1, 0, 6), new Vector3(0.3, RIM_HEIGHT + 0.6, 0), new Vector3(1.9, 1.6, -3.3)];
    for (const spot of spots) tap(...quick(screenOf(spot)));
    expect(poked[0]?.distanceTo(spots[0] as Vector3)).toBeLessThan(0.15);
    expect(poked[1]?.y).toBeGreaterThan(RIM_HEIGHT);
    expect(poked[1]?.z).toBeGreaterThan(-1);
    expect(poked[2]?.z).toBeLessThan(-2);
  });

  it("does not mistake a swipe, a long hold or a second finger for a tap", () => {
    const { tap, asked, screenOf } = table("larry-bird");
    const { x, y } = screenOf(new Vector3(0, 1, MYSTERY_Z));
    tap({ x, y, at: 0 }, { x: x + 40, y, at: 90 });
    tap({ x, y, at: 0 }, { x, y, at: 700 });
    tap({ x, y, at: 0, id: 2 }, { x, y, at: 90, id: 2 });
    expect(asked).toHaveLength(0);
  });

  it("waits while a page turns, never takes the focus from the field, and stops when the stage goes", () => {
    const { tap, asked, open, press, stop } = table("larry-bird");
    open.now = false;
    tap(...quick({ x: 200, y: 400 }));
    expect(asked).toHaveLength(0);
    open.now = true;
    expect(press().defaultPrevented).toBe(true);
    stop();
    tap(...quick({ x: 200, y: 400 }));
    expect(asked).toHaveLength(0);
  });
});
