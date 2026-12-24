import "./faces.css";

export interface Face {
  family: string;
  weight: number;
  /** Until the real one is here, or if it never comes. */
  stand: string;
}

/** Five other magazines and one poster. */
export const CLIPPED: readonly Face[] = [
  { family: "Anton", weight: 400, stand: "Impact, sans-serif" },
  { family: "Abril Fatface", weight: 400, stand: "Georgia, serif" },
  { family: "Alfa Slab One", weight: 400, stand: "Rockwell, Georgia, serif" },
  { family: "Bowlby One", weight: 400, stand: "\"Arial Black\", sans-serif" },
  { family: "Archivo Variable", weight: 900, stand: "\"Arial Black\", sans-serif" },
  { family: "Shrikhand", weight: 400, stand: "Georgia, serif" },
];
/** The same felt-tip hand as in the interface. */
export const HAND: Face = { family: "Shantell Sans Variable", weight: 620, stand: "\"Marker Felt\", \"Comic Sans MS\", cursive" };
/** Block letters sewn on a chest. */
export const BLOCK: Face = { family: "Graduate", weight: 400, stand: "\"Arial Black\", sans-serif" };

export const fontOf = (face: Face, size: number): string => `${face.weight} ${size}px "${face.family}", ${face.stand}`;

const waiting = new Set<() => void>();
let asked: Promise<void> | null = null;
let arrived = false;

/** Fetch every typeface once. Settles when they are here, or when it is clear that they will not come. */
export function loadFaces(): Promise<void> {
  asked ??= Promise.allSettled([...CLIPPED, HAND, BLOCK].map((face) => document.fonts.load(`${face.weight} 64px "${face.family}"`, "ABC #38"))).then(() => {
    arrived = true;
    for (const redraw of waiting) redraw();
    waiting.clear();
  });
  return asked;
}

/** Draw something again when the typefaces arrive. Gives back a way to forget it. */
export function whenFacesArrive(redraw: () => void): () => void {
  if (arrived) return () => undefined;
  void loadFaces();
  waiting.add(redraw);
  return () => { waiting.delete(redraw); };
}
