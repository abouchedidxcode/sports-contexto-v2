import type { CSSProperties } from "react";
import { Jersey } from "./Jersey";
import type { JerseyColors } from "./jerseyTrim";

const ROWS = 13;

/** A jersey that rolls to a second colour and back like a slot-machine reel. Slow, stepped and decorative; still under reduced motion. */
export function SlotJersey({ colors, label, scale = 4, delay = 0 }: { colors: [JerseyColors, JerseyColors]; label?: string; scale?: number; delay?: number }): React.ReactElement {
  const style = { "--jh": `${ROWS * scale}px`, "--d": `${delay}s` } as CSSProperties;
  return (
    <span className="reel" style={style} aria-hidden="true">
      <span className="reel-track">
        <Jersey {...colors[0]} label={label} scale={scale} />
        <Jersey {...colors[1]} label={label} scale={scale} />
        <Jersey {...colors[0]} label={label} scale={scale} />
      </span>
    </span>
  );
}
