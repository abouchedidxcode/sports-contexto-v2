"use client";
import { Paper } from "@/collage/ui/paper/Paper";

const heavy = (size: number, weight = 760, width = 90): React.CSSProperties => ({ fontSize: size, fontWeight: weight, fontStretch: `${width}%`, lineHeight: 1, letterSpacing: "-0.008em", wordSpacing: "0.04em" });

/** Every kind of paper on one page, for judging the kit beside the approved pictures. */
export function KitSheet(): React.ReactElement {
  return (
    <div style={{ width: 390, padding: "0 18px 40px", margin: "0 auto", display: "grid", gap: 26, background: "#1b1917" }}>
      <Paper look={{ kind: "strip" }} seed="strip" style={{ height: 52, margin: "0 30px" }} />
      <div style={{ display: "flex", gap: 40, alignItems: "center" }}>
        <Paper look={{ kind: "scrap", tone: "one", tape: [{ corner: "tl", long: 38 }, { corner: "br", long: 34 }] }} seed="clock" tilt={-3} style={{ width: 84, height: 72 }} />
        <Paper look={{ kind: "scrap", tone: "two", hug: true }} seed="Shooting guard" tilt={-6} style={{ width: 150, padding: "16px 10px", textAlign: "center", color: "var(--on-two)", ...heavy(26) }}>
          <span data-line style={{ display: "table", margin: "0 auto" }}>Shooting</span>
          <span data-line style={{ display: "table", margin: "0 auto" }}>guard</span>
        </Paper>
      </div>
      <Paper look={{ kind: "panel", staples: true, tape: [{ corner: "tl", long: 88, turn: -3, dx: 44, dy: -6 }] }} seed="panel" style={{ margin: "0 -4px", padding: "30px 28px 20px", minHeight: 210 }}>
        <Paper look={{ kind: "slot" }} seed="slot" style={{ height: 56, display: "grid", placeItems: "center", ...heavy(34) }}>Guess the player</Paper>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 20 }}>
          <Paper look={{ kind: "label", top: "one", under: "two" }} seed="hint" tilt={-2.4} style={{ width: 156, height: 70, display: "grid", placeItems: "center", color: "var(--on-one)", ...heavy(34) }}>Hint</Paper>
        </div>
      </Paper>
      <div style={{ display: "flex", gap: 24, alignItems: "center", flexWrap: "wrap" }}>
        {["#2", "#38", "#510"].map((rank) => (
          <Paper key={rank} look={{ kind: "scrap", tone: "cream", tape: [{ corner: "tl", long: 24 }] }} seed={rank} tilt={-5} style={{ padding: "7px 12px", font: "560 24px/1 var(--hand)", fontVariationSettings: "'BNCE' 24" }}>{rank}</Paper>
        ))}
        <Paper look={{ kind: "snip", tone: "night" }} seed="pass" tilt={1} style={{ padding: "14px 22px", color: "var(--cream)", ...heavy(20) }}>Pass</Paper>
        <Paper look={{ kind: "snip", tone: "news", clip: true }} seed="news" tilt={1} style={{ padding: "14px 22px", ...heavy(20) }}>Keep playing</Paper>
        <Paper look={{ kind: "scrap", tone: "oneSmall", pin: "two" }} seed="pinned" tilt={2} style={{ padding: "18px 14px 12px", color: "var(--on-one-small)", ...heavy(16, 700, 96) }}>Multi-time All-Star</Paper>
        <Paper look={{ kind: "scrap", tone: "news", staple: true, dots: true }} seed="stapled" tilt={-1} style={{ padding: "18px 14px 12px", ...heavy(16, 700, 96) }}>Teammates: Spurs</Paper>
      </div>
      <Paper look={{ kind: "page", tone: "cream", torn: "left", staples: true }} seed="page" style={{ height: 150, padding: 26, ...heavy(30, 900, 84) }}>How to play</Paper>
    </div>
  );
}
