import type { StageFrame } from "@/collage/contract";

type Insets = Pick<StageFrame, "top" | "right" | "bottom" | "left">;

/** What the last page of the interface covers, as `collage/ui/styles/final.css` lays it out: a pile below on a phone, a column on the right of everything wider. */
export function coveredByTheEnd(width: number, height: number): Insets {
  if (width >= 900 && height >= 560) return { top: 0, right: Math.round(Math.min(Math.max(width * 0.36, 420), 540)), bottom: 0, left: 0 };
  if (width > height && height < 560) return { top: 0, right: Math.round(Math.min(width * 0.52, 440)), bottom: 0, left: 0 };
  return { top: 0, right: 0, bottom: Math.round(height - Math.max(height * 0.37, 210)), left: 0 };
}
