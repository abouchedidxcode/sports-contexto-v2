import { paletteFor } from "@/collage/contract";

/** A plain court behind the interface, only here, to judge what has to be read on top of it. */
export function LabCourt({ round }: { round: number }): React.ReactElement {
  const { spot1, spot2, cream, night } = paletteFor(round);
  return (
    <svg viewBox="0 0 390 844" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", background: night }}>
      <rect y="236" width="390" height="608" fill={spot1} />
      <path d="M-40 268H430L640 700H-250Z" fill={spot2} />
      <path d="M34 268H356Q420 460 195 464Q-30 460 34 268Z" fill={cream} />
      <path d="M100 268H292Q330 400 195 404Q60 400 100 268Z" fill={spot1} />
      <path d="M-20 420Q195 620 410 420V540Q195 700 -20 540Z" fill={cream} opacity=".9" />
      <path d="M128 40H262V136H128Z" fill={cream} />
      <path d="M170 60H220V110H170Z" fill="none" stroke={spot1} strokeWidth="5" />
      <path d="M176 114H214L206 156H184Z" fill={cream} />
      <path d="M186 156H206V250H180Z" fill={spot2} />
      <ellipse cx="222" cy="222" rx="22" ry="54" fill="#17120f" stroke={cream} strokeWidth="4" />
      <ellipse cx="150" cy="250" rx="20" ry="50" fill="#8d8371" stroke={cream} strokeWidth="4" />
      <ellipse cx="140" cy="430" rx="18" ry="46" fill="#8d8371" stroke={cream} strokeWidth="4" />
    </svg>
  );
}
