import { formatPoints } from "@/lib/shared/format";
import { bandFor } from "@/engine/scoring";
import { ROUND_COUNT } from "@/engine/gauntlet";
import { totalPoints, type GauntletState } from "./gauntletState";
import { chainKind, shareBuckets } from "./share";
import { digitOn } from "@/components/arcade/chipColors";
import { trophy } from "@/components/arcade/sprites";
import type { Sprite } from "@/components/arcade/sprites";
import type { GauntletInfo } from "@/lib/shared/types";

export const SLIDE_WIDTH = 1080;
export const SLIDE_HEIGHT = 1920;
/** Instagram covers roughly the top 200px and bottom 250px of a story. */
export const SAFE_TOP = 200;
export const SAFE_BOTTOM = SLIDE_HEIGHT - 250;

/** One result chip: the same jersey colour and digit the in-app chip row shows for that round. */
export interface SlideChip { n: number; fill: string; digit: string }

/** Everything the slide shows. Spoiler-free: never holds a player name. */
export interface SlideData {
  title: string;
  kicker: string;
  points: string;
  grade: string;
  chips: SlideChip[];
  stats: string;
  host: string;
}

/** The host without protocol, e.g. "playproximo.com". Falls back to the raw text if it is not a URL. */
export function hostOf(origin: string): string {
  try { return new URL(origin).host; } catch { return origin.replace(/^[a-z]+:\/\//i, "").replace(/\/.*$/, ""); }
}

const count = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

/** Result colours for the shared image: how each round went (the same buckets as the emoji strip), never the team colours, so the picture gives no hint about the answers. */
const BUCKET_FILL = { swish: "#4be38a", bucket: "#4aa3ff", worked: "#ffd62e", late: "#ff9a2e", passed: "#8a96c8" } as const;
const PENDING_FILL = "#27418f";
const resultFills = (state: GauntletState): string[] => {
  const done = shareBuckets(state).map((bucket) => BUCKET_FILL[bucket]);
  return Array.from({ length: ROUND_COUNT }, (_, i) => done[i] ?? PENDING_FILL);
};

export function slideData(info: GauntletInfo, state: GauntletState, origin: string): SlideData {
  const total = totalPoints(state);
  const kind = chainKind(info);
  const guesses = state.rounds.reduce((sum, r) => sum + r.guesses.length, 0);
  const links = state.rounds.reduce((sum, r) => sum + r.links.length, 0);
  return {
    title: kind === "daily" ? `PROXIMO HOOPS #${info.number}` : "PROXIMO HOOPS",
    kicker: kind === "daily" ? "DAILY CHAIN" : kind === "preview" ? "PREVIEW CHAIN" : "RANDOM CHAIN",
    points: formatPoints(total),
    grade: bandFor(total),
    chips: resultFills(state).map((fill, i) => ({ n: i + 1, fill, digit: digitOn(fill) })),
    stats: `${count(guesses, "GUESS", "GUESSES")} · ${count(links, "LINK", "LINKS")}`,
    host: hostOf(origin),
  };
}

export interface SlideLayout {
  kickerY: number;
  logoY: number;
  logoW: number;
  logoH: number;
  titleY: number;
  pointsY: number;
  gradeY: number;
  squaresY: number;
  squareSize: number;
  squareGap: number;
  statsY: number;
  urlY: number;
  urlH: number;
}

export const MARGIN = 72;
const CONTENT_W = SLIDE_WIDTH - MARGIN * 2;

/** Vertical positions in px. logoAspect is height / width of the logo image. */
export function slideLayout(logoAspect: number): SlideLayout {
  const logoW = 760;
  const logoH = Math.round(Math.min(Math.max(logoW * logoAspect, 200), 360));
  const logoY = 270;
  const titleY = logoY + logoH + 80;
  const pointsY = titleY + 190;
  const gradeY = pointsY + 150;
  const squaresY = gradeY + 80;
  const squareSize = 118;
  return { kickerY: SAFE_TOP, logoY, logoW, logoH, titleY, pointsY, gradeY, squaresY, squareSize, squareGap: 12, statsY: squaresY + squareSize + 90, urlY: SAFE_BOTTOM - 150, urlH: 140 };
}

const DISPLAY = '"Press Start 2P", ui-monospace, monospace';
const BODY = '"Chakra Petch", "Trebuchet MS", sans-serif';

function shadowBox(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, border: string, borderW: number, offset: number): void {
  ctx.fillStyle = "#000";
  ctx.fillRect(x + offset, y + offset, w, h);
  ctx.fillStyle = border;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + borderW, y + borderW, w - borderW * 2, h - borderW * 2);
}

function text(ctx: CanvasRenderingContext2D, value: string, x: number, y: number, font: string, color: string, shadow = 0): void {
  ctx.font = font;
  if (shadow) { ctx.fillStyle = "#000"; ctx.fillText(value, x + shadow, y + shadow); }
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

/** Shrinks a display font size until the text fits the width. */
export function fitSize(ctx: CanvasRenderingContext2D, value: string, family: string, size: number, maxWidth: number): number {
  let fitted = size;
  ctx.font = `400 ${fitted}px ${family}`;
  while (fitted > 16 && ctx.measureText(value).width > maxWidth) { fitted -= 2; ctx.font = `400 ${fitted}px ${family}`; }
  return fitted;
}

function background(ctx: CanvasRenderingContext2D): void {
  const sky = ctx.createLinearGradient(0, 0, 0, SLIDE_HEIGHT);
  sky.addColorStop(0, "#07102f");
  sky.addColorStop(0.45, "#0a1646");
  sky.addColorStop(1, "#0a1646");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, SLIDE_WIDTH, SLIDE_HEIGHT);
  const glow = ctx.createRadialGradient(540, 420, 0, 540, 420, 700);
  glow.addColorStop(0, "#1d3fb0");
  glow.addColorStop(1, "rgba(29,63,176,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, SLIDE_WIDTH, SLIDE_HEIGHT);
  ctx.fillStyle = "rgba(74,163,255,0.07)";
  for (let line = 0; line < SLIDE_WIDTH; line += 54) ctx.fillRect(line, 0, 2, SLIDE_HEIGHT);
  for (let line = 0; line < SLIDE_HEIGHT; line += 54) ctx.fillRect(0, line, SLIDE_WIDTH, 2);
  const floorY = SLIDE_HEIGHT - 240;
  const wood = ctx.createLinearGradient(0, floorY, 0, SLIDE_HEIGHT);
  wood.addColorStop(0, "#d99448");
  wood.addColorStop(1, "#b9742f");
  ctx.fillStyle = wood;
  ctx.fillRect(0, floorY, SLIDE_WIDTH, 240);
  ctx.fillStyle = "rgba(0,0,0,0.14)";
  for (let plank = 0; plank < SLIDE_WIDTH; plank += 120) ctx.fillRect(plank, floorY, 4, 240);
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, floorY - 10, SLIDE_WIDTH, 10);
  ctx.fillRect(535, floorY - 10, 10, 250);
}

/** Paints a pixel sprite from its rows and palette at an integer scale. */
export function drawSprite(ctx: CanvasRenderingContext2D, sprite: Sprite, x: number, y: number, scale: number): void {
  sprite.rows.forEach((row, r) => {
    [...row].forEach((key, c) => {
      const color = sprite.palette[key];
      if (!color) return;
      ctx.fillStyle = color;
      ctx.fillRect(x + c * scale, y + r * scale, scale, scale);
    });
  });
}

/** Paints the whole slide. The logo is optional so the layout still works if the image cannot load. */
export function drawSlide(ctx: CanvasRenderingContext2D, data: SlideData, logo: CanvasImageSource | null, layout: SlideLayout): void {
  background(ctx);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  const kickerW = Math.round(data.kicker.length * 24 * 0.95 + 44);
  shadowBox(ctx, MARGIN, layout.kickerY, kickerW, 60, "#ff5a52", "#fff", 4, 6);
  text(ctx, data.kicker, MARGIN + 22, layout.kickerY + 41, `400 24px ${DISPLAY}`, "#fff");
  if (logo) ctx.drawImage(logo, (SLIDE_WIDTH - layout.logoW) / 2, layout.logoY, layout.logoW, layout.logoH);
  ctx.textAlign = "center";
  const titleSize = fitSize(ctx, data.title, DISPLAY, 44, CONTENT_W);
  text(ctx, data.title, SLIDE_WIDTH / 2, layout.titleY, `400 ${titleSize}px ${DISPLAY}`, "#fff", 6);
  const pointsSize = fitSize(ctx, data.points, DISPLAY, 150, CONTENT_W - 260);
  ctx.font = `400 ${pointsSize}px ${DISPLAY}`;
  const pointsW = ctx.measureText(data.points).width;
  const pointsX = (SLIDE_WIDTH - pointsW - 150) / 2;
  ctx.textAlign = "left";
  text(ctx, data.points, pointsX, layout.pointsY, `400 ${pointsSize}px ${DISPLAY}`, "#ffd62e", 6);
  text(ctx, "PTS", pointsX + pointsW + 28, layout.pointsY, `400 46px ${DISPLAY}`, "#fff", 4);
  const gradeSize = fitSize(ctx, data.grade, DISPLAY, 64, CONTENT_W - 190);
  ctx.font = `400 ${gradeSize}px ${DISPLAY}`;
  const gradeW = ctx.measureText(data.grade).width;
  const trophyScale = 7;
  const trophyW = (trophy.rows[0]?.length ?? 16) * trophyScale;
  const trophyH = trophy.rows.length * trophyScale;
  const groupX = (SLIDE_WIDTH - (trophyW + 36 + gradeW)) / 2;
  drawSprite(ctx, trophy, groupX, layout.gradeY - trophyH + 14, trophyScale);
  text(ctx, data.grade, groupX + trophyW + 36, layout.gradeY, `400 ${gradeSize}px ${DISPLAY}`, "#fff", 5);
  const n = data.chips.length;
  const rowW = n * layout.squareSize + Math.max(0, n - 1) * layout.squareGap;
  data.chips.forEach((chip, i) => {
    const x = (SLIDE_WIDTH - rowW) / 2 + i * (layout.squareSize + layout.squareGap);
    shadowBox(ctx, x, layout.squaresY, layout.squareSize, layout.squareSize, chip.fill, "#000", 5, 0);
    ctx.textAlign = "center";
    text(ctx, String(chip.n), x + layout.squareSize / 2, layout.squaresY + layout.squareSize / 2 + 16, `400 46px ${DISPLAY}`, chip.digit);
  });
  ctx.textAlign = "center";
  text(ctx, data.stats, SLIDE_WIDTH / 2, layout.statsY, `700 44px ${BODY}`, "#d3dcfa");
  shadowBox(ctx, MARGIN, layout.urlY, CONTENT_W, layout.urlH, "#ffd62e", "#fff", 6, 10);
  const urlSize = fitSize(ctx, data.host, DISPLAY, 44, CONTENT_W - 60);
  text(ctx, data.host, SLIDE_WIDTH / 2, layout.urlY + layout.urlH / 2 + urlSize / 2, `400 ${urlSize}px ${DISPLAY}`, "#0a1646");
}
