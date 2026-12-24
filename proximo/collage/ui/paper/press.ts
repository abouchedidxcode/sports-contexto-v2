import { contourOf, type Contour, type EdgeKind, type Spot, type TearStyle } from "./contour";
import { clear, mix } from "./ink";
import { between, ripple, seeded } from "./random";
import { patternOf, tiles } from "./tiles";

/** One sheet of paper, described. Sizes are CSS pixels, the picture is drawn at any pixel ratio. */
export interface Sheet {
  corners: readonly Spot[];
  /** One per side, starting at the top and going clockwise. */
  kinds: readonly EdgeKind[];
  tear: TearStyle;
  /** Colour of the printed surface. */
  tint: string;
  /** Colour inside the sheet, seen where it is torn. */
  core: string;
  /** Height above whatever lies underneath: 0 lies flat, 1 is a normal scrap, 2 is held up. */
  lift: number;
  /** 0 fresh to 1 left in the sun. */
  age: number;
  /** Folds that were pressed flat again. */
  creases: number;
  /** 0 to 1, how much print has rubbed off along edges and folds. */
  wear: number;
  /** Dark construction paper gets a different tooth. */
  dark?: boolean;
  seed: number;
}

export type Draw = CanvasRenderingContext2D;
/** Prints something on the sheet, clipped to its printed surface. */
export type Art = (draw: Draw, contour: Contour) => void;

const SHADE = "#1c0f06";

function shadow(draw: Draw, scale: number, contour: Contour, sheet: Sheet): void {
  if (sheet.lift <= 0) return;
  draw.save();
  draw.fillStyle = sheet.core;
  draw.shadowColor = `rgba(12,7,3,${0.34 + sheet.lift * 0.08})`;
  draw.shadowBlur = (3 + sheet.lift * 5.5) * scale;
  draw.shadowOffsetX = (0.7 + sheet.lift * 1.3) * scale;
  draw.shadowOffsetY = (1.1 + sheet.lift * 2.3) * scale;
  draw.fill(contour.outer);
  draw.shadowColor = "rgba(12,7,3,.42)";
  draw.shadowBlur = 1.5 * scale;
  draw.shadowOffsetX = 0.6 * scale;
  draw.shadowOffsetY = 0.9 * scale;
  draw.fill(contour.outer);
  draw.restore();
}

/** The raw inside of the paper: pale, rough, lit from the upper left, with loose fibres along the rip. */
function pulp(draw: Draw, scale: number, contour: Contour, sheet: Sheet): void {
  const torn = contour.rim.filter((spot) => spot.torn);
  draw.save();
  if (torn.length > 0) {
    const random = seeded(sheet.seed + 19);
    draw.lineCap = "round";
    draw.strokeStyle = clear(mix(sheet.core, "#ffffff", 0.2), 0.62);
    for (let i = 0; i < torn.length; i += 1 + Math.floor(random() * 4)) {
      const spot = torn[i];
      if (!spot || random() < 0.5) continue;
      const long = 0.3 + random() ** 4 * 1.7;
      const lean = (random() - 0.5) * 3.4;
      draw.lineWidth = 0.24 + random() * 0.3;
      draw.beginPath();
      draw.moveTo(spot.x - spot.nx, spot.y - spot.ny);
      draw.quadraticCurveTo(spot.x + spot.nx * long * 0.6, spot.y + spot.ny * long * 0.6, spot.x + spot.nx * long - spot.ny * lean, spot.y + spot.ny * long + spot.nx * lean);
      draw.stroke();
    }
  }
  draw.clip(contour.outer);
  draw.fillStyle = sheet.core;
  draw.fill(contour.outer);
  if (torn.length > 0) {
    const rough = patternOf(draw, tiles().pulp, scale, sheet.seed);
    draw.fillStyle = rough;
    draw.fill(contour.outer);
    draw.save();
    draw.shadowColor = clear(SHADE, 0.42);
    draw.shadowBlur = 1 * scale;
    draw.shadowOffsetX = 0.3 * scale;
    draw.shadowOffsetY = 0.5 * scale;
    draw.fillStyle = mix(sheet.core, "#ffffff", 0.16);
    draw.fill(contour.ply);
    draw.restore();
    draw.globalAlpha = 0.7;
    draw.fillStyle = rough;
    draw.fill(contour.ply);
    draw.globalAlpha = 1;
  }
  draw.lineWidth = 1.8;
  draw.strokeStyle = "rgba(255,255,255,.55)";
  draw.stroke(contour.outerLit);
  draw.strokeStyle = clear(SHADE, 0.26);
  draw.stroke(contour.outerDim);
  draw.restore();
}

/** Folds that were flattened again. Each one starts at a side and dies out somewhere on the sheet. */
function creases(draw: Draw, box: Box, sheet: Sheet): void {
  const random = seeded(sheet.seed + 61);
  for (let i = 0; i < sheet.creases; i++) {
    const steep = random() < 0.35;
    const start: Spot = steep ? [between(random, 0.12, 0.88) * box.width, 0] : [0, between(random, 0.12, 0.88) * box.height];
    const angle = steep ? Math.PI / 2 + (random() - 0.5) * 0.9 : (random() - 0.5) * 0.75;
    const reach = Math.hypot(box.width, box.height) * between(random, 0.4, 1);
    const wander = ripple(sheet.seed + i * 91);
    const from = random() * 0.1;
    const steps = Math.ceil(reach / 5);
    const ending: Spot = [start[0] + Math.cos(angle) * reach, start[1] + Math.sin(angle) * reach];
    const fading = (tone: string, strong: number): CanvasGradient => {
      const line = draw.createLinearGradient(start[0], start[1], ending[0], ending[1]);
      line.addColorStop(0, clear(tone, strong));
      line.addColorStop(0.55, clear(tone, strong * 0.7));
      line.addColorStop(1, clear(tone, 0));
      return line;
    };
    for (const [shift, tone, wide] of [[0.75, fading(SHADE, 0.17), 1.4], [-0.35, fading("#fffcf2", 0.4), 0.8]] as const) {
      draw.beginPath();
      for (let j = 0; j <= steps; j++) {
        const along = (from + (j / steps) * (1 - from)) * reach;
        const off = wander(along / 26) * 2.2 + wander(along / 5 + 30) * 0.5 + shift;
        const x = start[0] + Math.cos(angle) * along - Math.sin(angle) * off;
        const y = start[1] + Math.sin(angle) * along + Math.cos(angle) * off;
        if (j === 0) draw.moveTo(x, y); else draw.lineTo(x, y);
      }
      draw.strokeStyle = tone;
      draw.lineWidth = wide;
      draw.stroke();
    }
  }
}

/** Print that has come off: flakes along the rim, thickest at corners, and a few long scuffs. */
function wear(draw: Draw, box: Box, contour: Contour, sheet: Sheet): void {
  if (sheet.wear <= 0) return;
  const random = seeded(sheet.seed + 77);
  const patch = ripple(sheet.seed + 81);
  draw.fillStyle = clear(mix(sheet.core, sheet.tint, 0.12), 0.82);
  contour.rim.forEach((spot, i) => {
    const worn = patch(i / 23) * 0.6 + patch(i / 7 + 50) * 0.4;
    if (worn < 0.18 || random() > sheet.wear * worn * 1.6) return;
    const inward = random() ** 2 * 5 * sheet.wear + (spot.torn ? 1.5 : 0);
    const wide = 0.35 + random() * 1.1;
    draw.fillRect(spot.x - spot.nx * inward - wide / 2, spot.y - spot.ny * inward - wide / 2, wide, 0.35 + random() * 0.8);
  });
  // Corners take the most knocks.
  for (const [cx, cy] of sheet.corners) {
    const reach = 5 + random() * 11 * sheet.wear;
    for (let i = 0; i < reach * 5 * sheet.wear; i++) {
      const far = random() ** 1.7 * reach;
      const angle = random() * Math.PI * 2;
      const wide = 0.4 + random() * 1.5 * (1 - far / reach);
      draw.fillRect(cx + Math.cos(angle) * far, cy + Math.sin(angle) * far, wide, 0.4 + random() * 0.9);
    }
  }
  draw.lineCap = "round";
  for (let i = 0; i < Math.round(sheet.wear * 5); i++) {
    const x = random() * box.width;
    const y = random() * box.height;
    const angle = -0.5 + random() * 1.4;
    const long = 5 + random() * 20;
    draw.strokeStyle = clear(mix(sheet.core, sheet.tint, 0.25), 0.2 + random() * 0.35);
    draw.lineWidth = 0.35 + random() * 0.45;
    draw.beginPath();
    draw.moveTo(x, y);
    draw.quadraticCurveTo(x + Math.cos(angle) * long * 0.5 + 1, y + Math.sin(angle) * long * 0.5 - 1, x + Math.cos(angle) * long, y + Math.sin(angle) * long);
    draw.stroke();
  }
}

/** Old paper is never one flat colour: warmer rims, a few soft clouds. */
function age(draw: Draw, box: Box, sheet: Sheet): void {
  if (sheet.age <= 0) return;
  const random = seeded(sheet.seed + 43);
  const spots = 3 + Math.round((box.width * box.height) / 42000);
  for (let i = 0; i < spots; i++) {
    const rim = i < 3;
    const x = rim ? (random() < 0.5 ? 0 : box.width) : random() * box.width;
    const y = random() * box.height;
    const reach = between(random, 28, 90) * (rim ? 1.25 : 0.8);
    const cloud = draw.createRadialGradient(x, y, 0, x, y, reach);
    const tone = random() < 0.72 ? "#8a5a22" : "#fffdf4";
    cloud.addColorStop(0, clear(tone, 0.12 * sheet.age));
    cloud.addColorStop(1, clear(tone, 0));
    draw.fillStyle = cloud;
    draw.fillRect(x - reach, y - reach, reach * 2, reach * 2);
  }
}

/** Specks that were in the pulp, and a little dirt. */
function grit(draw: Draw, box: Box, sheet: Sheet): void {
  const random = seeded(sheet.seed + 97);
  for (let i = 0; i < (box.width * box.height) / 5200; i++) {
    draw.fillStyle = clear(sheet.dark ? "#f4e9d0" : SHADE, 0.12 + random() * 0.28);
    draw.beginPath();
    draw.ellipse(random() * box.width, random() * box.height, 0.25 + random() * 0.55, 0.2 + random() * 0.3, random() * 3, 0, Math.PI * 2);
    draw.fill();
  }
}

export interface Box { width: number; height: number }

/** Prints one sheet: shadow, raw pulp, printed surface, art, folds, wear, and the thickness of the edge. The context is in CSS pixels. */
export function press(draw: Draw, scale: number, box: Box, sheet: Sheet, art?: Art): Contour {
  const contour = contourOf(sheet.corners, sheet.kinds, sheet.seed, sheet.tear);
  shadow(draw, scale, contour, sheet);
  pulp(draw, scale, contour, sheet);
  draw.save();
  draw.clip(contour.outer);
  if (sheet.tear.fibre > 0) {
    draw.save();
    draw.shadowColor = clear(SHADE, 0.5);
    draw.shadowBlur = 1.3 * scale;
    draw.shadowOffsetX = 0.4 * scale;
    draw.shadowOffsetY = 0.7 * scale;
    draw.fillStyle = sheet.tint;
    draw.fill(contour.print);
    draw.restore();
  }
  draw.clip(contour.print);
  draw.fillStyle = sheet.tint;
  draw.fill(contour.print);
  age(draw, box, sheet);
  art?.(draw, contour);
  creases(draw, box, sheet);
  draw.fillStyle = patternOf(draw, sheet.dark ? tiles().black : tiles().grain, scale, sheet.seed);
  draw.fill(contour.print);
  grit(draw, box, sheet);
  wear(draw, box, contour, sheet);
  draw.lineWidth = 1.3;
  draw.strokeStyle = sheet.dark ? "rgba(255,246,226,.2)" : "rgba(255,255,255,.42)";
  draw.stroke(contour.printLit);
  draw.strokeStyle = clear(SHADE, 0.24);
  draw.stroke(contour.printDim);
  draw.restore();
  return contour;
}
