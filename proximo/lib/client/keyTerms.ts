/**
 * Splits clue and reason sentences into the words that carry the fact (strong: college, team, country, years, "roster", "MVP"),
 * the connector words around them (weak: "Went to", "like", "Both played for") and everything else (plain), so a clue scans fast.
 * Driven by the exact templates the engine emits (engine/connections.ts linkPhrase and engine/explain.ts); an unknown sentence
 * comes back as one plain segment, never altered.
 */
export type TermKind = "strong" | "weak" | "plain" | "name";
export interface Term { text: string; kind: TermKind }

type Rule = { build: (name: string) => RegExp; kinds: TermKind[] };
const escape = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const CLUE_RULES: Rule[] = [
  { build: (a) => new RegExp(`^(Teammates|Shared a roster)( with )(${a})(?:( \\()(including )?(.+)(\\)))?$`), kinds: ["strong", "weak", "name", "plain", "weak", "strong", "plain"] },
  { build: (a) => new RegExp(`^(Went to )(.+?)(, like )(${a})$`), kinds: ["weak", "strong", "weak", "name"] },
  { build: (a) => new RegExp(`^(Is )(${a})('s )(.+)$`), kinds: ["weak", "name", "weak", "strong"] },
  { build: (a) => new RegExp(`^(Entered the league in )(the same year)( as )(${a})$`), kinds: ["weak", "strong", "weak", "name"] },
  { build: (a) => new RegExp(`^(Is from )(.+?)(, like )(${a})$`), kinds: ["weak", "strong", "weak", "name"] },
  { build: (a) => new RegExp(`^(Is also )(an NBA MVP|a Defensive Player of the Year)(, like )(${a})$`), kinds: ["weak", "strong", "weak", "name"] },
];

const REASON_RULES: { re: RegExp; kinds: TermKind[] }[] = [
  { re: /^(Brothers|Father and son|Related|Shared teammates|Same era)$/, kinds: ["strong"] },
  { re: /^(Teammates)( for )(\d+ seasons?)$/, kinds: ["strong", "weak", "strong"] },
  { re: /^(Teammates)(: )(.+)$/, kinds: ["strong", "weak", "strong"] },
  { re: /^(Both played for the )(.+?)( \(in different eras\))?$/, kinds: ["weak", "strong", "weak"] },
  { re: /^(Both went to )(.+)$/, kinds: ["weak", "strong"] },
  { re: /^(Both from )(.+)$/, kinds: ["weak", "strong"] },
  { re: /^(Same rookie class)( \(\d{4}\))$/, kinds: ["strong", "strong"] },
  { re: /^(Rookie classes)( a year or two apart)$/, kinds: ["strong", "weak"] },
  { re: /^(Both )(Defensive Players of the Year|MVPs|Finals MVPs|multiple-time champions|Hall of Famers)$/, kinds: ["weak", "strong"] },
  { re: /^(Similar role)(: )(.+)$/, kinds: ["strong", "weak", "strong"] },
  { re: /^(Different eras|Different generations|Different position)(: )(.+)$/, kinds: ["strong", "weak", "weak"] },
  { re: /^(No team, college or country link)$/, kinds: ["strong"] },
];

function apply(text: string, re: RegExp, kinds: TermKind[]): Term[] | null {
  const match = re.exec(text);
  if (!match) return null;
  const out: Term[] = [];
  for (let i = 1; i < match.length; i++) {
    const part = match[i];
    if (part) out.push({ text: part, kind: kinds[i - 1] ?? "plain" });
  }
  return out;
}

/** Segments of one clue line about the mystery player; the earlier player's name is its own segment. */
export function clueTerms(text: string, anchorName: string): Term[] {
  const name = escape(anchorName);
  for (const rule of CLUE_RULES) {
    const hit = apply(text, rule.build(name), rule.kinds);
    if (hit) return hit;
  }
  const at = text.indexOf(anchorName);
  if (at < 0) return [{ text, kind: "plain" }];
  const out: Term[] = [];
  if (at > 0) out.push({ text: text.slice(0, at), kind: "plain" });
  out.push({ text: anchorName, kind: "name" });
  if (at + anchorName.length < text.length) out.push({ text: text.slice(at + anchorName.length), kind: "plain" });
  return out;
}

/** Segments of a guess reason such as "Teammates: Cavaliers and Lakers". */
export function reasonTerms(text: string): Term[] {
  for (const rule of REASON_RULES) {
    const hit = apply(text, rule.re, rule.kinds);
    if (hit) return hit;
  }
  return [{ text, kind: "plain" }];
}
