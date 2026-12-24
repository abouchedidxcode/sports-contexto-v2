"use client";
import { useLayoutEffect, useRef, type CSSProperties, type ElementType, type HTMLAttributes, type ReactNode, type Ref } from "react";
import type { Theme } from "../theme/theme";
import { useTheme } from "../theme/ThemeContext";
import { empty } from "./empty";
import { BLEED, hasFront, type Line, type Look } from "./looks";
import { paint } from "./painters";
import { seedOf } from "./random";

export interface PaperProps extends HTMLAttributes<HTMLElement> {
  look: Look;
  /** Anything stable: the same word always gives the same tear. */
  seed?: string;
  /** Degrees. */
  tilt?: number;
  as?: ElementType;
  paperRef?: Ref<HTMLElement>;
  children?: ReactNode;
}

const MAX_PIXELS = 1_500_000;

/** Sharp on every screen, but a full-page sheet never costs more memory than it can show. */
function scaleFor(width: number, height: number): number {
  const wanted = Math.min(3, Math.max(1, window.devicePixelRatio || 1));
  return Math.min(wanted, Math.max(1, Math.sqrt(MAX_PIXELS / ((width + BLEED * 2) * (height + BLEED * 2)))));
}

function linesOf(root: HTMLElement): Line[] {
  return [...root.querySelectorAll<HTMLElement>("[data-line]")].map((line) => ({ left: line.offsetLeft, right: line.offsetLeft + line.offsetWidth, top: line.offsetTop, bottom: line.offsetTop + line.offsetHeight }));
}

function print(root: HTMLElement, back: HTMLCanvasElement, front: HTMLCanvasElement | null, look: Look, theme: Theme, seed: number): void {
  const width = root.offsetWidth;
  const height = root.offsetHeight;
  if (width === 0 || height === 0) return;
  const lines = look.kind === "scrap" && look.hug ? linesOf(root) : [];
  const scale = scaleFor(width, height);
  const key = JSON.stringify([look, theme.id, seed, width, height, scale, lines]);
  if (back.dataset["print"] === key) return;
  back.dataset["print"] = key;
  const contexts = [back, front].map((canvas) => {
    if (!canvas) return null;
    canvas.width = Math.round((width + BLEED * 2) * scale);
    canvas.height = Math.round((height + BLEED * 2) * scale);
    canvas.style.width = `${canvas.width / scale}px`;
    canvas.style.height = `${canvas.height / scale}px`;
    const context = canvas.getContext("2d");
    context?.setTransform(scale, 0, 0, scale, BLEED * scale, BLEED * scale);
    return context;
  });
  const [behind, over] = contexts;
  if (behind) paint({ back: behind, front: over ?? null, width, height, scale, theme, seed, lines }, look);
}

/** A piece of paper that is torn, cut, folded and taped to fit whatever is written on it. The words stay real text. */
export function Paper({ look, seed = "scrap", tilt, as: Tag = "div", paperRef, className, style, children, ...rest }: PaperProps): React.ReactElement {
  const theme = useTheme();
  const root = useRef<HTMLElement | null>(null);
  const back = useRef<HTMLCanvasElement>(null);
  const front = useRef<HTMLCanvasElement>(null);
  const number = seedOf(seed);
  const key = JSON.stringify(look);

  /* Before the effect that prints, so that a second start prints again. */
  useLayoutEffect(() => {
    const sheets = [back.current, front.current];
    return () => empty(...sheets);
  }, []);

  useLayoutEffect(() => {
    const element = root.current;
    const behind = back.current;
    if (!element || !behind) return undefined;
    const draw = (): void => print(element, behind, front.current, look, theme, number);
    draw();
    const watch = new ResizeObserver(draw);
    watch.observe(element);
    const lens = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    lens.addEventListener("change", draw);
    return () => { watch.disconnect(); lens.removeEventListener("change", draw); };
    // `key` stands for `look`, which is often written inline.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, theme, number]);

  const attach = (element: HTMLElement | null): void => {
    root.current = element;
    if (typeof paperRef === "function") paperRef(element);
    else if (paperRef) (paperRef as React.RefObject<HTMLElement | null>).current = element;
  };

  return (
    <Tag ref={attach} className={`cg-paper${className ? ` ${className}` : ""}`} style={tilt === undefined ? style : { ...style, "--tilt": `${tilt}deg` } as CSSProperties} {...rest}>
      <canvas ref={back} className="cg-paper-back" aria-hidden="true" />
      {children}
      {hasFront(look) && <canvas ref={front} className="cg-paper-front" aria-hidden="true" />}
    </Tag>
  );
}
