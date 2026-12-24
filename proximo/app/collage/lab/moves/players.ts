import type { Look, Paint } from "@/collage/contract";

/** Bodies to try moves on, from the pack's own numbers. */
const person = (id: string, inches: number, pounds: number, cut: Look["cut"], style: Look["style"], jersey: string, trim: string, skin: string, hand: Look["hand"] = "R"): { look: Look; paint: Paint } => ({
  look: { id, height: inches * 2.54, weight: pounds * 0.45359, source: "profile", hand, cut, style, gear: [] },
  paint: { skin, jersey, trim, piping: "#ffffff", code: null },
});

export const PLAYERS = {
  muggsy: person("muggsy-bogues", 63, 136, "loose", "handler", "#1f8a96", "#5b2a86", "#8a5a3c"),
  webb: person("spud-webb", 66, 133, "short", "flyer", "#c8352b", "#f2c230", "#7a4a30"),
  iverson: person("allen-iverson", 72, 165, "baggy", "handler", "#d9d3c4", "#1b3f94", "#8f5d3f"),
  jordan: person("michael-jordan", 78, 216, "loose", "flyer", "#c4202c", "#17120f", "#6e4127"),
  bird: person("larry-bird", 81, 220, "short", "shooter", "#0f7a45", "#f4efe2", "#e2b492"),
  barkley: person("charles-barkley", 78, 252, "short", "post", "#5b2a86", "#f2661f", "#7d4c32"),
  durant: person("kevin-durant", 83, 240, "slim", "shooter", "#1a7fc4", "#f2661f", "#5d3723"),
  oneal: person("shaquille-o-neal", 85, 325, "baggy", "tower", "#f0b51c", "#5b2a86", "#5a3522"),
  yao: person("yao-ming", 90, 310, "baggy", "tower", "#c4202c", "#e8e2d2", "#d9a87f"),
  manute: person("manute-bol", 91, 200, "short", "tower", "#f2a900", "#1a3f94", "#3c241a"),
} as const;
export type PlayerName = keyof typeof PLAYERS;
export const isPlayer = (name: string): name is PlayerName => name in PLAYERS;
