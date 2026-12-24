import { memo } from "react";
import { underline } from "../../draw";

const drawn = new Map<string, { path: string; box: string }>();

function lineFor(seed: string, passes: number, dry: number): { path: string; box: string } {
  const key = `${seed}:${passes}:${dry}`;
  const known = drawn.get(key);
  if (known) return known;
  const ink = underline(100, { width: 5.4, seed, passes, dry, shake: 1 });
  const { x, y, width, height } = ink.box;
  const made = { path: ink.path, box: `${x} ${y} ${width} ${height}` };
  drawn.set(key, made);
  return made;
}

/** A word somebody ran a marker under. The line belongs to the word, so it moves and wraps with it. */
export const Underline = memo(function Underline({ children, seed, passes = 1, dry = 0.35, className }: { children: string; seed?: string; passes?: number; dry?: number; className?: string }): React.ReactElement {
  const line = lineFor(seed ?? children, passes, dry);
  return (
    <span className={`cg-underlined${className ? ` ${className}` : ""}`}>
      <svg className="cg-underline" viewBox={line.box} preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d={line.path} fill="currentColor" /></svg>
      {children}
    </span>
  );
});
