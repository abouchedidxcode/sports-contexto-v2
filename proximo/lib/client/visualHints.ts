import { FRANCHISE_NAMES } from "@/engine/franchises";
import type { LinkDTO } from "@/lib/shared/types";

// Format only the clue already on screen, including saved games. Unknown templates keep their full text.
const positions = new Set(["point guard", "shooting guard", "small forward", "power forward", "center", "guard", "forward"]);
const title = (value: string): string => value.charAt(0).toUpperCase() + value.slice(1);
export interface EraVisual { position: string; start: string; end: string }
export interface PathVisual { teams: { code: string | null; name: string }[]; count: number; since1970: boolean }
export type FactIcon = Honor | "calendar" | "people" | "college" | "pin" | "draft" | "ruler" | "flame";
export interface FactVisual { icon: FactIcon | null; label: string }
export interface IdentifierVisual { letters: string[]; fact: FactVisual }

/** "Point guard. Debuted in the mid '90s, played into the early '10s." as a position and the two ends of a career, each ready for its own caption. */
export function eraHint(text: string): EraVisual | null {
  const match = /^([^.]+)\. (?:Debuted in the ([^,]+)|(Career began in or before 1970)), (?:played into the (.+)|played as recently as (\d{4}-\d{2})|(retired within a few years)|(played his last season the same decade))\.$/.exec(text);
  if (!match) return null;
  if (!match[1]!.toLowerCase().split(" and ").every((role) => positions.has(role))) return null;
  return {
    position: match[1]!,
    start: match[3] ? "1970 or earlier" : title(match[2]!),
    end: match[6] ? "A few years later" : match[7] ? "Same decade" : title(match[4] ?? match[5]!),
  };
}

const codes = new Map(Object.entries(FRANCHISE_NAMES).filter(([code]) => !code.startsWith("ABA-")).map(([code, name]) => [name, code]));
for (const [name, code] of Object.entries({ SuperSonics: "SEA", Bullets: "WAS", Bobcats: "CHA", Braves: "BUF", Royals: "CIN", Nationals: "SYR" })) codes.set(name, code);

/** The career path as team codes in order. A shortened path keeps its gap as "+4". */
export function pathHint(text: string): PathVisual | null {
  const match = /^(One-franchise career: |Spent his NBA years from 1970 with the |Career path(?: since 1970)?: )(.+?)(?: \((\d+) teams\))?\.$/.exec(text);
  if (!match) return null;
  const teams: { code: string | null; name: string }[] = [];
  for (const name of match[2]!.split(" → ")) {
    if (name === "…") {
      if (!match[3]) return null;
      teams.push({ name: `+${Number(match[3]) - 4}`, code: null });
      continue;
    }
    const names = name.split("/");
    if (names.some((part) => !codes.has(part))) return null;
    teams.push({ name, code: codes.get(names[0]!)! });
  }
  return { teams, count: match[3] ? Number(match[3]) : teams.length, since1970: match[1]!.includes("1970") };
}

type Honor = "crown" | "trophy" | "shield" | "star" | "hall";
const honors = new Map<string, readonly [Honor, string]>([
  ["Won the NBA MVP award.", ["crown", "NBA MVP"]],
  ["Won the NBA MVP award more than once.", ["crown", "Multiple NBA MVPs"]],
  ["Won an NBA championship as a player.", ["trophy", "NBA champion"]],
  ["Won multiple NBA championships as a player.", ["trophy", "Multiple NBA titles"]],
  ["Won Defensive Player of the Year.", ["shield", "Defensive Player of the Year"]],
  ["Named an All-Star multiple times.", ["star", "Multi-time All-Star"]],
  ["Member of the Basketball Hall of Fame.", ["hall", "Basketball Hall of Fame"]],
]);

/** A short label and an icon for a one-line fact. Unknown wording comes back whole with no icon. */
export function factHint(text: string): FactVisual {
  const award = honors.get(text);
  if (award) return { icon: award[0], label: award[1] };
  const seasons = /^(?:Appeared in|Played) (\d+ NBA seasons?)\.$/.exec(text);
  if (seasons) return { icon: "calendar", label: seasons[1]! };
  const teammate = /^Spent (\d+) seasons as a teammate of (.+)\.$/.exec(text);
  if (teammate) return { icon: "people", label: `${teammate[1]} seasons with ${teammate[2]}` };
  const college = /^Played college basketball at (.+)\.$/.exec(text);
  if (college) return { icon: "college", label: college[1]! };
  const country = /^From outside the United States: (.+)\.$/.exec(text);
  if (country) return { icon: "pin", label: country[1]!.replace(/^the /, "") };
  if (/^(Brother of|Son of|Father of|Related to) .+\.$/.test(text)) return { icon: "people", label: text.slice(0, -1) };
  if (text === "Went undrafted.") return { icon: "draft", label: "Undrafted" };
  const draft = /^A (top-5|lottery|first-round draft|second-round|later-round draft) pick(?:, drafted in the (\d{4}s))?\.$/.exec(text);
  if (draft) return { icon: "draft", label: title(draft[1]!) + " pick" + (draft[2] ? ` · ${draft[2]}` : "") };
  if (text.startsWith("Listed ")) return { icon: "ruler", label: text.slice(7, -1).replace(/^around /, "≈ ").replace(/^between /, "").replace(" and ", text.includes("lbs") ? " · " : " – ") };
  const style = /^A (pass-first playmaker|high-volume rebounder) by the numbers\.$/.exec(text);
  if (style) return { icon: "flame", label: title(style[1]!) };
  if (/^A career \d+-point scorer\.$/.test(text)) return { icon: "flame", label: title(text.slice(2, -1)) };
  return { icon: null, label: text };
}

/** "Initials S. N. ..." as one tile per letter plus the supporting fact. */
export function identifierHint(text: string): IdentifierVisual | null {
  const match = /^Initials ((?:\p{L}\. ?)+)(.*)$/u.exec(text);
  if (!match) return null;
  return { letters: [...match[1]!.replace(/[. ]/g, "")], fact: factHint(match[2]!) };
}

export interface LinkVisual { icon: FactIcon; label: string; note: string }

/** What joins two players, short enough to sit between their jerseys. The earlier player is on the left, so "His son" reads left to right. Null when unfamiliar. */
export function linkVisual({ text, withName }: Pick<LinkDTO, "text" | "withName">): LinkVisual | null {
  if (!text.includes(withName)) return null;
  const [before, after] = text.split(withName) as [string, string];
  // One stint per line, and a year range never breaks at its dash.
  if (before === "Teammates with ") return { icon: "people", label: "Teammates", note: after.replace(/^ \((?:including )?|\)$/g, "").replaceAll(" and ", "\n").replaceAll("\u2013", "\u2060\u2013\u2060") };
  if (before.startsWith("Entered the league in the same year")) return { icon: "calendar", label: "Same rookie year", note: "" };
  if (before === "Is ") {
    const relation = /^'s (brother|son|father|a family member)$/.exec(after)?.[1];
    return relation ? { icon: "people", label: relation === "a family member" ? "Family" : `His ${relation}`, note: "" } : null;
  }
  const shared = /^(Went to|Is from|Is also an?) (.+), like $/.exec(before);
  if (!shared) return null;
  if (shared[1] === "Went to") return { icon: "college", label: title(shared[2]!), note: "Same college" };
  if (shared[1] === "Is from") return { icon: "pin", label: title(shared[2]!), note: "Same country" };
  return { icon: shared[2] === "NBA MVP" ? "crown" : "shield", label: shared[2]!, note: "Both won it" };
}
