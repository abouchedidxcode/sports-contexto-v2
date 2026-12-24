import { memo } from "react";
import { Paper } from "../paper/Paper";
import type { ToneName } from "../theme/theme";
import { seedOf } from "../paper/random";

/** Letters cut from five other magazines. `grow` evens out how large each face looks at the same size. */
const FACES = [
  { family: "Anton", grow: 1.04, weight: 400 },
  { family: "Abril Fatface", grow: 1.02, weight: 400 },
  { family: "Alfa Slab One", grow: 0.84, weight: 400 },
  { family: "Bowlby One", grow: 0.82, weight: 400 },
  { family: "Archivo Variable", grow: 1, weight: 900 },
] as const;
const PAPERS: readonly ToneName[] = ["cream", "clip", "night", "top", "news", "under"];

/** One word as a ransom note: every letter on its own snip, no two neighbours alike. The caller gives the word to screen readers. */
export const Letters = memo(function Letters({ word, size, seed = word, className }: { word: string; /** CSS pixels. Without it the style sheet decides. */ size?: number; seed?: string; className?: string }): React.ReactElement {
  const start = seedOf(seed);
  return (
    <span className={`cg-letters${className ? ` ${className}` : ""}`} aria-hidden="true" style={size === undefined ? undefined : { fontSize: size }}>
      {[...word].map((letter, i) => {
        if (letter === " ") return <span key={i} className="cg-letter-gap" />;
        const chance = seedOf(`${seed}:${i}`);
        const face = FACES[(start + i * 3 + (chance % 2)) % FACES.length] as (typeof FACES)[number];
        const tone = PAPERS[(start + i * 5) % PAPERS.length] as ToneName;
        return (
          <Paper key={i} as="span" look={chance % 3 === 0 ? { kind: "scrap", tone, tear: 3 } : { kind: "snip", tone, lift: 0.8 }} seed={`${seed}:${i}`} tilt={((chance >> 4) % 15) - 7}
            className="cg-letter" style={{ "--i": i, color: `var(--on-${tone})`, fontFamily: `"${face.family}", var(--heavy)`, fontWeight: face.weight, fontSize: `${face.grow}em`, translate: `0 ${((chance >> 9) % 9) - 4}%` } as React.CSSProperties}>
            {letter}
          </Paper>
        );
      })}
    </span>
  );
});
