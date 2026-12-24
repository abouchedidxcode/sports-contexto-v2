import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Jersey } from "@/components/arcade/Jersey";
import { layOut } from "@/components/arcade/jerseyLettering";
import { franchiseJersey } from "@/components/arcade/jerseyTrim";
import { contrastRatio } from "@/components/arcade/chipColors";
import { TEAM_COLORS } from "@/components/arcade/teamColors";

describe("rendered jersey (Watch My Sports cut, arcade lighting)", () => {
  it("has one footprint for every label, 11 by 13 units, so a row of jerseys lines up", () => {
    for (const label of ["7", "DR", "CHI"]) expect(renderToStaticMarkup(<Jersey body="#ce1141" label={label} scale={2} />)).toContain('width="22" height="26"');
  });
  it("letters a number, initials or franchise code (never more than three characters) as paths and stays decorative", () => {
    const html = renderToStaticMarkup(<Jersey body="#1d4fb3" label="lakers" scale={3} />);
    expect(html).toContain('data-label="LAK"');
    expect(html).not.toContain("<text");
    expect(html).toContain('aria-hidden="true"');
  });
  it("picks readable lettering for light and dark bodies", () => {
    expect(renderToStaticMarkup(<Jersey body="#111111" label="1" />)).toContain('fill="#ffffff" fill-rule="evenodd"');
    expect(renderToStaticMarkup(<Jersey body="#ffd62e" label="1" />)).toContain('fill="#0a1646" fill-rule="evenodd"');
  });
  it("can draw every character a jersey uses", () => {
    for (const letter of "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789?") expect(layOut(letter).glyphs).toHaveLength(1);
  });
});

describe("franchise trim", () => {
  it("keeps the body colour the chain board already uses and a trim that separates from it", () => {
    for (const [franchise, colors] of Object.entries(TEAM_COLORS)) {
      const look = franchiseJersey(franchise);
      expect(look.body).toBe(colors[0]);
      expect(contrastRatio(look.body, look.trim), franchise).toBeGreaterThan(1.05);
    }
  });
  it("gives no two franchises the same jersey", () => {
    const looks = Object.keys(TEAM_COLORS).map((franchise) => JSON.stringify(franchiseJersey(franchise)));
    expect(new Set(looks).size).toBe(looks.length);
  });
});
