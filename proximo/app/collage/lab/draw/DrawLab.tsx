"use client";
import { COVER_PALETTE, ROUND_PALETTES } from "@/collage/contract/palettes";
import type { Palette } from "@/collage/contract/palettes";
import { Edges } from "./sheets/Edges";

const SHEETS: Record<string, (props: { palette: Palette }) => React.ReactElement> = { edges: Edges };

/** The specimen sheet. `?show=edges` for one part, `?palette=sherbet` for one colour set. */
export function DrawLab({ show, palette }: { show: string; palette: string }): React.ReactElement {
  const chosen = [COVER_PALETTE, ...ROUND_PALETTES].find(({ id }) => id === palette) ?? COVER_PALETTE;
  const parts = Object.entries(SHEETS).filter(([name]) => !show || show.split(",").includes(name));
  return (
    <main style={{ background: "#3a3632", minHeight: "100vh", padding: 10, fontFamily: "system-ui", color: "#f4e9d0" }}>
      {parts.map(([name, Part]) => <section key={name} data-sheet={name} style={{ marginBottom: 24 }}><Part palette={chosen} /></section>)}
    </main>
  );
}
