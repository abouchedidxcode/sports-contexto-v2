import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { HowToScreen } from "@/components/arcade/HowToScreen";
import { ROUND_COUNT } from "@/engine/gauntlet";
import { BENCHMARK, PLAYER_MAX, SHOT_CLOCK_REBOUND_SECONDS, SHOT_CLOCK_SECONDS, SHOT_TIERS } from "@/engine/scoring";
import { formatPoints } from "@/lib/shared/format";
import { HOWTO_LIMITS, howToSlides, plain, wordCount } from "@/lib/client/howto";

const slides = howToSlides();
const markup = renderToStaticMarkup(<HowToScreen open startsGame onClose={() => undefined} onFinish={() => undefined} />);
const textOf = (html: string): string => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

describe("How to play copy", () => {
  it("has exactly three slides, each within the word limits", () => {
    expect(slides).toHaveLength(HOWTO_LIMITS.slides);
    for (const slide of slides) {
      expect(wordCount(slide.title), slide.title).toBeLessThanOrEqual(HOWTO_LIMITS.titleWords);
      expect(slide.lines.length, slide.title).toBeLessThanOrEqual(HOWTO_LIMITS.lines);
      let total = 0;
      for (const line of slide.lines) {
        expect(wordCount(line), line).toBeLessThanOrEqual(HOWTO_LIMITS.lineWords);
        expect(plain(line).match(/[.!?](\s|$)/g)?.length ?? 0, `one or two short sentences per line: ${line}`).toBeLessThanOrEqual(HOWTO_LIMITS.sentencesPerLine);
        total += wordCount(line);
      }
      expect(total, `${slide.title}: reading time`).toBeLessThanOrEqual(HOWTO_LIMITS.slideWords);
    }
  });

  it("points slide 1 at proximity and clues, and ends slide 3 on the daily chain", () => {
    const [first, second, third] = slides;
    const note = first?.note ?? "";
    for (const text of [note, third?.note ?? ""]) {
      expect(wordCount(text)).toBeLessThanOrEqual(HOWTO_LIMITS.noteWords);
      expect(plain(text).match(/[.!?](\s|$)/g)?.length ?? 0).toBeLessThanOrEqual(HOWTO_LIMITS.noteSentences);
    }
    expect(plain(note)).toBe("Use player proximity and clues to guide your next guess.");
    expect(second?.note).toBeUndefined();
    expect(plain(third?.note ?? "")).toBe("New chain daily. Same for everyone.");
    expect((third?.lines ?? []).map(plain)).toContain("Fewer hints. More points.");
    const squash = (text: string): string => text.replace(/\s+/g, "");
    expect(squash(textOf(markup))).toContain(squash(plain(note)));
  });

  it("uses the calm vocabulary", () => {
    for (const word of ["wrong", "invalid", "failed", "incorrect"]) expect(textOf(markup).toLowerCase()).not.toContain(word);
    expect(textOf(markup)).toContain("closer");
    expect(textOf(markup)).toContain("Farther");
  });

  it("takes its numbers from the engine constants", () => {
    const [, clues, score] = slides;
    const cluesText = (clues?.lines ?? []).map(plain).join(" ");
    expect(cluesText).toContain(`Each of the ${ROUND_COUNT} players`);
    expect(cluesText).toContain(`${SHOT_CLOCK_SECONDS}-second shot clock`);
    expect(cluesText).toContain(`resets it to ${SHOT_CLOCK_REBOUND_SECONDS} seconds`);
    const scoreText = (score?.lines ?? []).map(plain).join(" ");
    expect(scoreText).toContain(`Up to ${PLAYER_MAX} points per player`);
    expect(scoreText).toContain(`${formatPoints(BENCHMARK)} is a great night`);
  });

  it("renders the score demo from the shot-clock tiers", () => {
    const text = textOf(markup);
    expect(text).toContain(`+${SHOT_TIERS[0]?.points}`);
    expect(text).toContain(`+${SHOT_TIERS[2]?.points}`);
  });

  it("labels the sample clue as an example without extra tags, and never calls it yours", () => {
    expect(markup).not.toContain("ht-tag");
    expect(textOf(markup)).not.toContain("Your starting clue");
    expect(textOf(markup)).toContain("Example clue");
  });

  it("renders every slide, the dots and the right primary button", () => {
    for (const slide of slides) expect(markup).toContain(slide.title);
    expect((markup.match(/aria-label="Go to slide \d/g) ?? []).length).toBe(3);
    expect(textOf(markup)).toContain("Next");
    expect(textOf(renderToStaticMarkup(<HowToScreen open startsGame={false} onClose={() => undefined} onFinish={() => undefined} />))).toContain("Next");
  });

  it("does not hard-code the numbers the engine owns", () => {
    for (const file of ["lib/client/howto.ts", "components/arcade/howto/HowToDemos.tsx", "components/arcade/HowToScreen.tsx"]) {
      const source = fs.readFileSync(path.join(process.cwd(), file), "utf8");
      expect(source, file).not.toMatch(/\b(220|24|1,?000|1,?540)\b|\bseven\b/i);
    }
  });
});
