import { useId } from "react";

const BAND = "M11 19L33 43L60 9L87 43L109 19L101 68Q60 82 19 68Z";

/** The King of the Court crown from Watch My Sports, relit in Proximo's gold. Reserved for an MVP finish. Decorative. */
export function Crown({ size = 96 }: { size?: number }): React.ReactElement {
  const id = useId().replace(/:/g, "");
  return (
    <svg className="mvp-crown" width={size} height={size * 0.7} viewBox="0 0 120 84" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff7c2" /><stop offset="0.45" stopColor="#ffd62e" /><stop offset="0.62" stopColor="#f2a90a" /><stop offset="1" stopColor="#b86a08" />
        </linearGradient>
        <clipPath id={`${id}c`}><path d={BAND} /></clipPath>
      </defs>
      <path d={BAND} fill={`url(#${id}g)`} stroke="#7a3f00" strokeWidth="3" strokeLinejoin="round" />
      <g clipPath={`url(#${id}c)`}>
        <path d="M0 62Q60 78 120 62V84H0Z" fill="#7a3f00" opacity="0.4" />
        <path d="M11 19L33 43L60 9L64 14L34 54L14 34Z" fill="#fff" opacity="0.35" />
      </g>
      {[[11, 16, 6.5], [60, 8, 7], [109, 16, 6.5]].map(([x, y, r]) => (
        <g key={x}><circle cx={x} cy={y} r={r} fill="#ffd62e" stroke="#7a3f00" strokeWidth="2" /><circle cx={(x as number) - 2} cy={(y as number) - 2} r="2.2" fill="#fff" /></g>
      ))}
      <path d="M60 46L69 57L60 68L51 57Z" fill="#e03a3e" stroke="#7a3f00" strokeWidth="1.5" /><path d="M60 46L69 57H51Z" fill="#ff9a8f" />
      <circle cx="35" cy="57" r="5" fill="#4aa3ff" stroke="#7a3f00" strokeWidth="1.5" /><circle cx="85" cy="57" r="5" fill="#4aa3ff" stroke="#7a3f00" strokeWidth="1.5" />
    </svg>
  );
}
