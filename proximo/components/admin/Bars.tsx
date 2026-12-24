import type { ReactElement } from "react";

/** Server-rendered inline SVG bars. `values` are plotted oldest to newest; null renders as an empty slot. */
export function Spark({ values, label, max }: { values: (number | null)[]; label: string; max?: number }): ReactElement {
  const top = max ?? Math.max(1, ...values.map((value) => value ?? 0));
  const width = 8;
  return (
    <svg className="ad-spark" viewBox={`0 0 ${values.length * width} 32`} preserveAspectRatio="none" role="img" aria-label={label}>
      {values.map((value, i) => {
        const height = value === null ? 0 : Math.max(value > 0 ? 1 : 0, (value / top) * 32);
        return <rect key={i} x={i * width + 1} y={32 - height} width={width - 2} height={height} />;
      })}
    </svg>
  );
}

/** Horizontal CSS bar filled to value/max. Decorative: the number is always printed next to it. */
export function Bar({ value, max }: { value: number | null; max: number }): ReactElement {
  const percent = value === null || max <= 0 ? 0 : Math.min(100, (value / max) * 100);
  return <span className="ad-bar" aria-hidden="true"><span style={{ width: `${percent}%` }} /></span>;
}
