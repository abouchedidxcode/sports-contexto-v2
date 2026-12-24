import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { ClosenessMeter } from "@/components/arcade/ClosenessMeter";
import { PointsLadder } from "@/components/arcade/PointsLadder";
import { HintPanel } from "@/components/arcade/HintPanel";
import { emptyRound } from "@/lib/client/gauntletState";
import { SHOT_TIERS } from "@/engine/scoring";

const textOf = (html: string): string => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const count = (html: string, needle: RegExp): number => (html.match(needle) ?? []).length;

describe("ClosenessMeter", () => {
  it("lights the steps for the zone and names the group, not the pool", () => {
    const html = renderToStaticMarkup(<ClosenessMeter zone="midrange" />);
    expect(count(html, /<i class="on"/g)).toBe(4);
    expect(count(html, /<i class=""/g)).toBe(2);
    expect(textOf(html)).toBe("Top 40");
    expect(html).toContain('aria-label="Top 40. 4 of 6 steps toward the mystery player."');
  });

  it("can drop the visible label for a caller that prints it elsewhere, keeping the accessible label", () => {
    const html = renderToStaticMarkup(<ClosenessMeter zone="three" label={false} />);
    expect(textOf(html)).toBe("");
    expect(html).toContain('aria-label="Top 120. 3 of 6 steps toward the mystery player."');
  });

  it("reads Outside the top 400 at the far end and fills for the mystery player", () => {
    expect(textOf(renderToStaticMarkup(<ClosenessMeter zone="far" />))).toBe("Outside the top 400");
    expect(count(renderToStaticMarkup(<ClosenessMeter zone="far" />), /<i class="on"/g)).toBe(1);
    expect(count(renderToStaticMarkup(<ClosenessMeter zone="target" />), /<i class="on"/g)).toBe(6);
  });
});

describe("PointsLadder", () => {
  it("shows every outcome from the scoring table and marks only the earned one", () => {
    const html = renderToStaticMarkup(<PointsLadder hints={1} />);
    for (const tier of SHOT_TIERS) expect(textOf(html)).toContain(String(tier.points));
    expect(count(html, /is-yours/g)).toBe(1);
    expect(html).toMatch(/is-yours[^>]*aria-current="step"[^>]*><b class="num">130<\/b><span>1 hint<\/span><em class="you-tag">You<\/em>/);
  });

  it("lights nothing after a pass and adds no explanatory text", () => {
    const html = renderToStaticMarkup(<PointsLadder hints={null} />);
    expect(count(html, /is-yours/g)).toBe(0);
    expect(textOf(html)).not.toMatch(/Points depend|Guesses are free/);
  });
});

describe("Reveal button", () => {
  it("names the next tab and its cost, and keeps the full worth in the accessible name", () => {
    const html = renderToStaticMarkup(<HintPanel round={emptyRound()} busy={false} onHint={() => undefined} part="row" brief="Teams" />);
    expect(textOf(html)).toMatch(/^\s*Reveal Teams\s*(&minus;|−)90 pts$/);
    expect(html).toMatch(/aria-label="Reveal Hint: [^"]*Worth 220 now, 130 after\."/);
  });
});

describe("LatestRow", () => {
  it("is one history-style row: rank, name and main reason, with no zone name or LATEST tag", async () => {
    const { LatestRow } = await import("@/components/arcade/LatestRow");
    const guess = { guessId: "g1", guessName: "Kobe Bryant", rank: 101, zone: "three", solved: false, reasons: [{ kind: "award", text: "Both MVPs" }] } as unknown as Parameters<typeof LatestRow>[0]["guess"];
    const html = renderToStaticMarkup(<LatestRow guess={guess} />);
    expect(textOf(html)).toBe("#101 Kobe Bryant Both MVPs");
    expect(html).not.toMatch(/Three-point line/i);
    expect((html.match(/class="row is-latest"/g) ?? []).length).toBe(1);
  });
});
