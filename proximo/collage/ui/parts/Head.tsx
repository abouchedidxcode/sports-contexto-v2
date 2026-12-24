"use client";
import { memo, useEffect, useLayoutEffect, useRef } from "react";
import { empty } from "../paper/empty";
import { clear } from "../paper/ink";
import { patternOf, tiles } from "../paper/tiles";
import { photoOf } from "./faces";

type Draw = CanvasRenderingContext2D;
const CREAM = "#f6efdf";
const INK = "#17120f";
/** Right half of a bare paper head, crown to neck, as shares of its height from the middle line. */
const HALF = [[0, 0.02], [0.13, 0.05], [0.215, 0.15], [0.245, 0.3], [0.248, 0.4], [0.285, 0.4], [0.3, 0.46], [0.275, 0.54], [0.24, 0.55], [0.222, 0.66], [0.165, 0.78], [0.14, 0.82], [0.145, 0.95], [0.08, 0.98], [0, 0.985]] as const;

/** Nobody in particular: a head cut from bare paper with an illustrator's guide lines, so a missing photo never looks like a mistake. */
function blankHead(tall: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(tall * 0.76);
  canvas.height = tall;
  const draw = canvas.getContext("2d");
  if (!draw) return canvas;
  const middle = canvas.width / 2;
  const ring = [...HALF.map(([x, y]) => [middle + x * tall, y * tall] as const), ...HALF.slice(1, -1).reverse().map(([x, y]) => [middle - x * tall, y * tall] as const)];
  draw.beginPath();
  ring.forEach(([x, y], i) => {
    const [nextX, nextY] = ring[(i + 1) % ring.length] as readonly [number, number];
    if (i === 0) draw.moveTo((x + nextX) / 2, (y + nextY) / 2); else draw.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
  });
  draw.closePath();
  draw.fillStyle = "#e4d9be";
  draw.fill();
  draw.clip();
  draw.fillStyle = clear(INK, 0.2);
  for (let y = 0; y < tall; y += tall / 46) for (let x = middle + ((y / (tall / 46)) % 2) * (tall / 92); x < canvas.width; x += tall / 46) {
    const share = (x - middle) / (canvas.width / 2) - 0.12 + (y > tall * 0.8 ? 0.5 : 0);
    if (share <= 0) continue;
    draw.beginPath();
    draw.arc(x, y, Math.min(1, share) * tall * 0.0105, 0, Math.PI * 2);
    draw.fill();
  }
  draw.strokeStyle = clear(INK, 0.55);
  draw.lineWidth = tall * 0.008;
  draw.setLineDash([tall * 0.024, tall * 0.018]);
  draw.beginPath();
  draw.moveTo(middle, tall * 0.04);
  draw.quadraticCurveTo(middle + tall * 0.02, tall * 0.4, middle, tall * 0.8);
  draw.moveTo(middle - tall * 0.24, tall * 0.44);
  draw.quadraticCurveTo(middle, tall * 0.48, middle + tall * 0.24, tall * 0.44);
  draw.stroke();
  return canvas;
}

/** The same picture as one flat colour, for borders and shadows. */
function flat(source: CanvasImageSource, width: number, height: number, tint: string): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const draw = canvas.getContext("2d");
  if (!draw) return canvas;
  draw.drawImage(source, 0, 0, width, height);
  draw.globalCompositeOperation = "source-in";
  draw.fillStyle = tint;
  draw.fillRect(0, 0, width, height);
  return canvas;
}

function toNewsprint(draw: Draw, width: number, height: number): void {
  const picture = draw.getImageData(0, 0, width, height);
  const { data } = picture;
  for (let i = 0; i < data.length; i += 4) {
    const light = (0.3 * (data[i] ?? 0) + 0.6 * (data[i + 1] ?? 0) + 0.1 * (data[i + 2] ?? 0)) / 255;
    const tone = Math.min(1, Math.max(0, (light - 0.5) * 1.22 + 0.54));
    data[i] = 28 + tone * 208;
    data[i + 1] = 23 + tone * 202;
    data[i + 2] = 20 + tone * 180;
  }
  draw.putImageData(picture, 0, 0);
}

/** Cut out with scissors: a pale border that keeps small corners, a shadow to the lower right, paper grain over the print. */
function paste(canvas: HTMLCanvasElement, source: CanvasImageSource, ratio: number, size: number, scale: number, grey: boolean): void {
  const border = Math.max(1.6, size * 0.034) * scale;
  const margin = Math.ceil(border * 2 + 3 * scale);
  const tall = Math.round(size * scale) - margin * 2;
  const wide = Math.round(tall * ratio);
  canvas.width = wide + margin * 2;
  canvas.height = tall + margin * 2;
  canvas.style.width = `${canvas.width / scale}px`;
  canvas.style.height = `${canvas.height / scale}px`;
  const draw = canvas.getContext("2d");
  if (!draw) return;
  const stamp = (picture: HTMLCanvasElement, reach: number, x = 0, y = 0): void => {
    for (let i = 0; i < 11; i++) draw.drawImage(picture, margin + x + Math.cos(i * 0.5712 + 0.2) * reach, margin + y + Math.sin(i * 0.5712 + 0.2) * reach);
  };
  const shade = flat(source, wide, tall, "#120a04");
  const rim = flat(source, wide, tall, CREAM);
  draw.globalAlpha = 0.09;
  stamp(shade, border * 1.15, scale * 1.4, scale * 2.4);
  draw.globalAlpha = 1;
  stamp(rim, border);
  const print = document.createElement("canvas");
  print.width = wide;
  print.height = tall;
  const pen = print.getContext("2d");
  if (!pen) return;
  pen.imageSmoothingQuality = "high";
  pen.drawImage(source, 0, 0, wide, tall);
  if (grey) toNewsprint(pen, wide, tall);
  pen.globalCompositeOperation = "source-atop";
  pen.globalAlpha = 0.55;
  pen.fillStyle = patternOf(pen, tiles().grain, scale, 7);
  pen.fillRect(0, 0, wide, tall);
  draw.drawImage(print, margin, margin);
  empty(shade, rim, print);
}

export interface HeadProps {
  /** Only ever a player who has been solved or passed. */
  id: string;
  /** Height in CSS pixels, border included. */
  size: number;
  /** Newsprint, for a passed player. */
  grey?: boolean;
  className?: string;
}

/** A player's head cut out of a photo, or a bare paper head when there is no photo. */
export const Head = memo(function Head({ id, size, grey = false, className }: HeadProps): React.ReactElement {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const sheet = canvas.current;
    return () => empty(sheet);
  }, []);
  useEffect(() => {
    let left = false;
    const scale = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
    void photoOf(id).then((photo) => {
      const target = canvas.current;
      if (left || !target) return;
      if (photo) paste(target, photo, photo.naturalWidth / photo.naturalHeight, size, scale, grey);
      else { const blank = blankHead(Math.round(size * scale * 1.2)); paste(target, blank, blank.width / blank.height, size, scale, false); empty(blank); }
      target.dataset["ready"] = "1";
    });
    return () => { left = true; };
  }, [id, size, grey]);
  return <canvas ref={canvas} className={`cg-head${className ? ` ${className}` : ""}`} width={1} height={1} style={{ width: size * 0.8, height: size }} aria-hidden="true" />;
});
