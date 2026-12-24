import { CanvasTexture } from "three";
import type { Paint } from "../contract/figure";

// Compass cuts on a 60 by 80 pattern. Counters are knocked out of the
// same patch as the letter. These are original letters for the magazine.
const patches: Record<string, string> = {
  A: "M0 80L17 0H43L60 80H41L38 62H21L18 80ZM24 48H36L30 15Z",
  B: "M1 0H48L59 11V31L51 39L59 46V69L48 80H1ZM20 15V32H37L40 29V18L37 15ZM20 47V65H37L40 62V50L37 47Z",
  C: "M58 29H39V18L36 15H23L20 18V62L23 65H36L39 62V51H58V69L47 80H12L1 69V11L12 0H47L58 11Z",
  D: "M1 0H43L59 15V65L43 80H1ZM20 15V65H35L40 60V20L35 15Z",
  E: "M1 0H59V16H21V32H50V47H21V64H59V80H1Z",
  F: "M2 0H59V16H22V34H51V49H22V80H2Z",
  G: "M58 26H39V18L36 15H23L20 18V62L23 65H39V50H30V35H58V80H12L1 69V11L12 0H47L58 11Z",
  H: "M1 0H21V31H39V0H59V80H39V48H21V80H1Z",
  I: "M4 0H56V15H40V65H56V80H4V65H20V15H4Z",
  J: "M17 0H58V68L46 80H12L1 69V48H20V62L23 65H36L39 62V16H17Z",
  K: "M1 0H20V32L39 0H60L38 36L60 80H38L26 51L20 59V80H1Z",
  L: "M2 0H23V63H59V80H2Z",
  M: "M0 0H21L30 30L39 0H60V80H44V31L34 61H26L16 31V80H0Z",
  N: "M1 0H20L41 45V0H59V80H40L19 35V80H1Z",
  O: "M12 0H48L59 11V69L48 80H12L1 69V11ZM20 18V62L23 65H37L40 62V18L37 15H23Z",
  P: "M1 0H48L59 11V41L48 52H20V80H1ZM20 15V36H37L40 33V18L37 15Z",
  Q: "M12 0H48L59 11V66L54 71L60 80H13L1 69V11ZM20 18V62L23 65H31L27 54H38L40 56V18L37 15H23Z",
  R: "M1 0H48L59 11V38L48 49L60 80H39L29 51H20V80H1ZM20 15V35H37L40 32V18L37 15Z",
  S: "M1 11L12 0H48L59 11V25H40V18L37 15H23L20 18V27L49 36L59 45V69L48 80H12L1 69V54H20V62L23 65H37L40 62V52L10 43L1 34Z",
  T: "M0 0H60V17H40V80H20V17H0Z",
  U: "M1 0H21V61L24 64H36L39 61V0H59V68L47 80H13L1 68Z",
  V: "M0 0H20L30 59L41 0H60L43 80H17Z",
  W: "M0 0H15L18 54L25 15H35L42 54L45 0H60L52 80H35L30 48L25 80H8Z",
  X: "M0 0H20L30 24L40 0H60L42 39L60 80H39L30 56L21 80H0L18 39Z",
  Y: "M0 0H20L30 29L40 0H60L40 48V80H20V48Z",
  Z: "M1 0H59V15L23 64H59V80H1V65L37 16H1Z",
};
const bone = "#fff4db",
  black = "#1b1512";
type Pattern = readonly [fill: string, edge: string, cast: string, slant: number, arch: number, tall: number, width: number];
function pattern({ code, trim, piping, jersey }: Paint): Pattern {
  switch (code) {
    case "LAL":
      return [trim, piping, black, 0.242, 4, 0.97, 1.02];
    case "BUF":
      return [piping, trim, trim, 0, 16, 0.85, 1.07];
    case "CHI":
      return [trim, piping, black, 0, 13, 0.932, 1.034];
    case "MEM":
      return [piping, trim, black, 0, -2, 0.886, 1.076];
    case "ORL":
      return [bone, trim, piping, 0.304, 8, 0.966, 0.98];
    case "HOU":
      return jersey === "#f7f3ea" ? [trim, bone, piping, 0.13, 0, 1.13, 0.899] : [trim, piping, piping, 0.086, 0, 1.09, 0.931];
    case "PHX":
      return [trim, piping, black, 0.31, 9, 0.93, 0.99];
    case "GSW":
      return [trim, piping, black, 0, 17, 0.89, 1.06];
    case "SEA":
      return [trim, piping, black, 0.24, 11, 0.98, 1.02];
    case "SAS":
      return [trim, piping, black, 0, 2, 1.08, 0.91];
    case "BOS":
      return [trim, jersey, black, 0, 17, 0.96, 1.04];
    case "DEN":
      return [trim, black, piping, 0, -5, 1.05, 1.01];
    case "MIA":
      return [bone, trim, black, 0.221, 2, 1.11, 0.93];
    case "DAL":
      return [trim, piping, black, 0.118, 7, 1.01, 1.04];
    case "MIL":
      return [trim, black, piping, 0, 10, 1.03, 1];
    default:
      return [bone, trim, black, 0.074, 6, 0.94, 1];
  }
}

function varsity(pen: CanvasRenderingContext2D, word: string, design: Pattern): void {
  const [fill, edge, cast, slant, arch, tall, width] = design;
  const letters = Array.from(word, (char) => new Path2D(patches[char]));
  pen.lineJoin = "round";
  for (const [colour, stroke, dx, dy] of [
    [cast, 11, 2, 4],
    [edge, 8, 0, 0],
    [fill, 0, 0, 0],
  ] as const) {
    letters.forEach((letter, i) => {
      const side = i - 1;
      pen.save();
      pen.translate(128 + side * 71 * width + dx, 54 + arch * (side * side - 0.5) + dy);
      pen.transform(width, 0.013 * arch * side, -slant, tall, 0, 0);
      pen.translate(-30, -40);
      if (stroke) {
        pen.lineWidth = stroke;
        pen.strokeStyle = colour;
        pen.stroke(letter);
      } else {
        pen.fillStyle = colour;
        pen.fill(letter, "evenodd");
      }
      pen.restore();
    });
  }
}

/** A small, transparent appliqué in the uniform's own spot colours. */
export function lettering(paint: Paint): CanvasTexture {
  const tile = document.createElement("canvas");
  tile.width = 256;
  tile.height = 112;
  if (!paint.code) return new CanvasTexture(tile);
  const pen = tile.getContext("2d")!;
  const word = paint.code.slice(0, 3).toUpperCase();
  const design = pattern(paint);
  if (/^[A-Z]{3}$/.test(word)) varsity(pen, word, design);
  // Leave an unprinted perimeter for the clamp samples beyond the mask.
  pen.setTransform(1, 0, 0, 1, 0, 0);
  pen.clearRect(0, 0, 256, 2);
  pen.clearRect(0, 110, 256, 2);
  pen.clearRect(0, 0, 2, 112);
  pen.clearRect(254, 0, 2, 112);
  return new CanvasTexture(tile);
}
