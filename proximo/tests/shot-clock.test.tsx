import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ShotClock, clockFace, clockStage } from "@/components/arcade/ShotClock";
import { BandLadder } from "@/components/arcade/BandLadder";
import { HintPanel } from "@/components/arcade/HintPanel";
import { stakesFor } from "@/lib/client/stakes";
import { emptyRound } from "@/lib/client/gauntletState";
import { reboundElapsed } from "@/lib/client/useShotClock";

const textOf = (html: string): string => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const calm = (text: string): void => { for (const word of ["wrong", "invalid", "failed", "incorrect", "game over"]) expect(text.toLowerCase()).not.toContain(word); };

describe("shot clock (D45)", () => {
  it("reads like an arena clock: whole seconds, then tenths under five", () => {
    expect(clockFace(24_000, false)).toBe("24");
    expect(clockFace(8_200, false)).toBe(" 9");
    expect(clockFace(4_760, false)).toBe("4.7");
    expect(clockFace(0, false)).toBe("0.0");
    expect(clockFace(0, true)).toBe("--");
    expect([clockStage(20_000, 0.83), clockStage(10_000, 0.42), clockStage(3_000, 0.12)]).toEqual(["calm", "warm", "hot"]);
  });
  it("tucks a small tenths digit into the corner only under five seconds, without resizing the clock", () => {
    const render = (remainingMs: number): string => renderToStaticMarkup(<ShotClock remainingMs={remainingMs} fraction={remainingMs / 24_000} stakes={stakesFor(0, 0)} nextLevel={1} paused={false} />);
    expect(render(5_000)).not.toContain("tenths");
    expect(render(4_700)).toContain("tenths");
    const viewBox = (html: string): string | undefined => /viewBox="([^"]+)"/.exec(html)?.[1];
    expect(viewBox(render(4_700))).toBe(viewBox(render(24_000)));
  });
  it("shows the tier, what the next hint costs, and lit bar segments", () => {
    const html = renderToStaticMarkup(<ShotClock remainingMs={17_200} fraction={0.72} stakes={stakesFor(0, 0)} nextLevel={1} paused={false} />);
    const text = textOf(html);
    expect((html.match(/class="sc-seg on/g) ?? []).length).toBe(18);
    expect(html).toContain("stage-calm");
    expect(text).toContain("220 pts · Next hint: \u221290 pts");
    calm(text);
  });
  it("rests once every hint is showing", () => {
    const html = renderToStaticMarkup(<ShotClock remainingMs={0} fraction={0} stakes={stakesFor(4, 4)} nextLevel={null} paused={false} />);
    expect(html).toContain("is-done");
    expect(textOf(html)).toContain("Every hint is showing");
  });
  it("offers Hint now with the exact point drop instead of a paid price", () => {
    const text = textOf(renderToStaticMarkup(<HintPanel round={emptyRound()} busy={false} onHint={() => undefined} part="row" />));
    expect(text).toContain("Hint now");
    expect(text).toContain("-90");
    expect(text).not.toMatch(/free after|paid/i);
  });
});

describe("band ladder", () => {
  it("marks the player's band and frames 1,000 as the feat", () => {
    const html = renderToStaticMarkup(<BandLadder total={860} />);
    expect(html).toMatch(/aria-current="true"[^>]*>.*ALL-STAR/);
    expect(textOf(html)).toContain("Break 1,000");
    expect(textOf(renderToStaticMarkup(<BandLadder total={1040} />))).toContain("Over 1,000");
    calm(textOf(html));
  });
});

describe("offensive rebound (D48)", () => {
  it("tops the clock up to 14 seconds left, and never takes time away", () => {
    expect(reboundElapsed(20_000, 24_000, 14)).toBe(10_000);
    expect(reboundElapsed(23_900, 24_000, 14)).toBe(10_000);
    expect(reboundElapsed(2_000, 24_000, 14)).toBe(2_000);
    expect(reboundElapsed(10_000, 24_000, 14)).toBe(10_000);
    expect(reboundElapsed(5_000, 10_000, 14)).toBe(0);
  });
});
