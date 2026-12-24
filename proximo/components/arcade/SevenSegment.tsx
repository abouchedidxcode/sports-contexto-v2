/**
 * Seven-segment LED digits, drawn as SVG so they read like an arena shot clock. Unlit segments stay faintly visible
 * (the "ghost 88" of a real LED panel). Always two digits wide, so the housing never changes size: "24" fills both cells,
 * while "4.7" is a full-size 4 with a small tenths digit tucked into the bottom right corner.
 */
const SEGMENTS: Record<string, string> = {
  a: "2,1 8,1 7,2.5 3,2.5", b: "8.5,1.5 8.5,8.5 7,7.8 7,3", c: "8.5,9.5 8.5,16.5 7,15 7,10.2",
  d: "2,17 8,17 7,15.5 3,15.5", e: "1.5,9.5 1.5,16.5 3,15 3,10.2", f: "1.5,1.5 1.5,8.5 3,7.8 3,3",
  g: "2,9 3,8.2 7,8.2 8,9 7,9.8 3,9.8",
};
const ON: Record<string, string> = {
  "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg", "-": "g",
};
const DIGIT_W = 10;
/** The tenths digit: about half size, sharing the big digits' baseline. */
const TENTHS_TRANSFORM = "translate(12.6 8.3) scale(0.52)";

function Digit({ char, transform, className }: { char: string; transform: string; className?: string }): React.ReactElement {
  const lit = ON[char] ?? "";
  return (
    <g transform={transform} className={className}>
      {Object.entries(SEGMENTS).map(([name, points]) => <polygon key={name} className={`seg${lit.includes(name) ? " on" : ""}`} points={points} />)}
    </g>
  );
}

export function SevenSegment({ value, className }: { value: string; className?: string }): React.ReactElement {
  const [whole = "", tenths] = value.split(".");
  return (
    <svg className={`seven-seg${className ? ` ${className}` : ""}`} viewBox="0 0 20 18" aria-hidden="true" focusable="false">
      {[...whole].map((char, i) => <Digit key={i} char={char} transform={`translate(${i * DIGIT_W} 0)`} />)}
      {tenths !== undefined && <circle className="seg on" cx={11} cy={16.2} r={1} />}
      {tenths !== undefined && <Digit char={tenths} transform={TENTHS_TRANSFORM} className="tenths" />}
    </svg>
  );
}
