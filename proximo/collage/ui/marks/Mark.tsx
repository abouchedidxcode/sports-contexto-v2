import { memo } from "react";
import { drawInk } from "../../draw";
import { SHAPES, type MarkName } from "./shapes";

const drawn = new Map<string, string>();

/** The marker drawing as one filled shape. Drawn once, then remembered. */
function pathFor(name: MarkName, weight: number): string {
  const key = `${name}:${weight}`;
  const known = drawn.get(key);
  if (known !== undefined) return known;
  const path = drawInk(SHAPES[name], { width: weight, nib: "marker", shake: 0.55, dry: 0.08, seed: name }).path;
  drawn.set(key, path);
  return path;
}

export interface MarkProps {
  name: MarkName;
  /** CSS pixels. */
  size?: number;
  /** Width of the line on the 24 grid. */
  weight?: number;
  className?: string;
}

/** A small picture drawn with the same marker that writes the tags. Decoration only: the words next to it carry the meaning. */
export const Mark = memo(function Mark({ name, size = 24, weight = 2.7, className }: MarkProps): React.ReactElement {
  return <svg className={className ?? "cg-mark"} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={pathFor(name, weight)} fill="currentColor" /></svg>;
});
