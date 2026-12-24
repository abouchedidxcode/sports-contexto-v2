import { memo, useId } from "react";

/** Seven segments per digit, printed instead of lit: solid ink where the segment is on, halftone where it is off. */
const SEGMENTS = {
  a: "7.4,3 36.6,3 28.6,11 15.4,11", b: "38.6,5 38.6,36.4 34,38.8 30.6,35.4 30.6,13", c: "38.6,41.6 38.6,73 30.6,65 30.6,42.6 34,39.2",
  d: "7.4,75 15.4,67 28.6,67 36.6,75", e: "5.4,41.6 10,39.2 13.4,42.6 13.4,65 5.4,73", f: "5.4,5 13.4,13 13.4,35.4 10,38.8 5.4,36.4",
  g: "11.8,39 15.6,35.2 28.4,35.2 32.2,39 28.4,42.8 15.6,42.8",
} as const;
const LIT: Readonly<Record<string, string>> = { "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg", "-": "g" };
const STEP = 44;

/** "24", " 9", "4.7" or "--". Always two digits wide, so the housing never changes. */
export const Digits = memo(function Digits({ value }: { value: string }): React.ReactElement {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const point = value.includes(".");
  return (
    <svg className="cg-digits" viewBox="0 0 90 78" aria-hidden="true" focusable="false">
      <defs>
        <pattern id={id} width="3.1" height="3.1" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3.1" height="3.1" fill="var(--digit)" opacity=".13" /><circle cx="1.55" cy="1.55" r=".86" fill="var(--digit)" opacity=".5" /></pattern>
      </defs>
      <g transform="translate(6.4 0) skewX(-4.6)">
        {[...value.replace(".", "")].slice(0, 2).map((char, i) => (
          <g key={i} transform={`translate(${i * STEP + 1} 0)`}>
            {Object.entries(SEGMENTS).map(([name, points]) => <polygon key={name} points={points} fill={(LIT[char] ?? "").includes(name) ? "var(--digit)" : `url(#${id})`} />)}
          </g>
        ))}
        {point && <circle cx={STEP + 1} cy="71.6" r="4.2" fill="var(--digit)" />}
      </g>
    </svg>
  );
});
