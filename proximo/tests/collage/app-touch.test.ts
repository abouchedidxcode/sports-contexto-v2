import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { patternFor, withTouch } from "@/collage/app/touch";
import type { Sound } from "@/collage/contract";
import { resetHapticsForTests } from "@/lib/client/haptics";

const silent = (): Sound => ({
  unlock: () => Promise.resolve(), play: vi.fn(), music: vi.fn(), tension: vi.fn(), setMuted: vi.fn(), isMuted: () => false, tap: () => null, dispose: vi.fn(),
});

describe("touch", () => {
  const vibrate = vi.fn(() => true);
  let stored: string | null = null;
  beforeEach(() => {
    stored = null;
    resetHapticsForTests();
    vibrate.mockClear();
    vi.stubGlobal("navigator", { vibrate });
    vi.stubGlobal("window", { localStorage: { getItem: () => stored, setItem: () => undefined } });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("is stronger for harder moments and never longer than the full pattern", () => {
    const soft = patternFor("paper.slap", { power: 0.1 }) as number[];
    const hard = patternFor("paper.slap", { power: 1 }) as number[];
    expect(soft[0]).toBeLessThan(hard[0] as number);
    expect(patternFor("paper.slap", { power: 9 })).toEqual(hard);
  });

  it("leaves quiet cues alone", () => {
    expect(patternFor("crowd.murmur")).toBeNull();
  });

  it("always plays the sound and ticks along", () => {
    const sound = silent();
    withTouch(sound).play("ball.slam", { power: 1 });
    expect(sound.play).toHaveBeenCalledWith("ball.slam", { power: 1 });
    expect(vibrate).toHaveBeenCalledTimes(1);
  });

  it("respects the haptics setting and phones without a motor", () => {
    stored = "off";
    withTouch(silent()).play("ball.slam");
    expect(vibrate).not.toHaveBeenCalled();
    resetHapticsForTests();
    stored = null;
    vi.stubGlobal("navigator", {});
    expect(() => withTouch(silent()).play("ball.slam")).not.toThrow();
  });
});
