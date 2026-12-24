/** Game-friendly franchise colours (primary, secondary, trim) for the reveal jersey. Original palette inspired by each team's general look. */
export const TEAM_COLORS: Record<string, [string, string, string]> = {
  ATL: ["#e03a3e", "#ffd21f", "#ffffff"], BOS: ["#1f9d55", "#ffffff", "#ffd21f"], BKN: ["#222222", "#ffffff", "#9aa0a6"], CHA: ["#1d8fa3", "#7b3fb8", "#ffffff"],
  CHI: ["#d0202e", "#111111", "#ffffff"], CLE: ["#8a1538", "#ffb81c", "#ffffff"], DAL: ["#1f5fbf", "#9aa0a6", "#ffffff"], DEN: ["#1a5fb4", "#ffc72c", "#e03a3e"],
  DET: ["#c8102e", "#1d4fb3", "#ffffff"], GSW: ["#1d4fb3", "#ffc72c", "#ffffff"], HOU: ["#ce1141", "#ffffff", "#111111"], IND: ["#1b3a7a", "#ffc72c", "#ffffff"],
  LAC: ["#c8102e", "#1d4fb3", "#ffffff"], LAL: ["#6f3fb5", "#ffc72c", "#ffffff"], MEM: ["#5d76a9", "#12173f", "#ffc72c"], MIA: ["#c8102e", "#111111", "#ffb81c"],
  MIL: ["#2f7d3a", "#eee1c6", "#ffffff"], MIN: ["#1f4f8f", "#2fbf71", "#ffffff"], NOP: ["#0c2340", "#c8102e", "#b4975a"], NYK: ["#1d5fbf", "#f58426", "#ffffff"],
  OKC: ["#1d9bd6", "#ef3b24", "#ffc72c"], ORL: ["#1d6fc9", "#111111", "#c4ced4"], PHI: ["#1d5fbf", "#e03a3e", "#ffffff"], PHX: ["#e56020", "#5b2d90", "#ffffff"],
  POR: ["#e03a3e", "#111111", "#ffffff"], SAC: ["#5a2d81", "#8d9093", "#ffffff"], SAS: ["#2b2b2b", "#c4ced4", "#ffffff"], TOR: ["#c8102e", "#111111", "#c4ced4"],
  UTA: ["#3b2a85", "#2fbf71", "#ffc72c"], WAS: ["#1d3a8a", "#e03a3e", "#ffffff"],
};
export const teamPalette = (franchise: string): [string, string, string] => TEAM_COLORS[franchise] ?? ["#e56020", "#1d3a8a", "#ffffff"];

const channel = (value: number): number => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4);
/** Navy or white lettering, whichever has the higher WCAG contrast on a jersey colour. */
export function readableOn(hex: string): string {
  const value = hex.replace("#", "");
  const full = value.length === 3 ? [...value].map((c) => c + c).join("") : value;
  const [red, green, blue] = [0, 2, 4].map((i) => channel(parseInt(full.slice(i, i + 2), 16) / 255));
  const lum = 0.2126 * (red as number) + 0.7152 * (green as number) + 0.0722 * (blue as number);
  return (lum + 0.05) / (0.0085 + 0.05) > 1.05 / (lum + 0.05) ? "#0a1646" : "#ffffff";
}
