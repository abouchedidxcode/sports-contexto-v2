"use client";
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { KEYBOARD_MIN, sameView, shapeOf, viewOf, type View } from "./shape";

interface KeyboardBox extends EventTarget { boundingRect: DOMRect }
type WithKeyboard = Navigator & { virtualKeyboard?: KeyboardBox };

/** Height of a pretend keyboard, for the lab and for captures. */
export const PretendKeyboard = createContext(0);

const SETTLE_MS = 700;
const START: View = { width: 390, full: 844, top: 0, height: 844, keyboard: false, shape: "tall" };
/** What the keyboard covered last time, so the next time the page can move out of the way before the browser says so. */
let remembered = 0;

/** Follows the window, the browser's toolbars and the touch keyboard. */
export function useView(layer: RefObject<HTMLElement | null>, typing: boolean): View {
  const [view, setView] = useState<View>(START);
  const pretend = useContext(PretendKeyboard);
  const expecting = useRef(0);

  const read = useRef<() => void>(() => undefined);
  read.current = () => {
    const element = layer.current;
    if (!element) return;
    const visual = window.visualViewport;
    const reported = (navigator as WithKeyboard).virtualKeyboard?.boundingRect.height ?? 0;
    const touch = pretend > 0 || window.matchMedia("(pointer: coarse)").matches;
    const overlay = pretend > 0 ? (typing ? pretend : 0) : Math.max(reported, expecting.current);
    const next = viewOf({ width: element.clientWidth, full: element.clientHeight, visual: visual ? { top: visual.offsetTop, height: visual.height, scale: visual.scale } : null, overlay, typing, touch });
    if (next.keyboard && pretend === 0 && expecting.current === 0) remembered = next.full - next.height;
    setView((last) => (sameView(last, next) ? last : next));
  };

  useLayoutEffect(() => { read.current(); }, [typing, pretend]);
  useEffect(() => {
    const element = layer.current;
    if (!element) return undefined;
    const update = (): void => { expecting.current = 0; read.current(); };
    const watch = new ResizeObserver(() => read.current());
    watch.observe(element);
    const visual = window.visualViewport;
    const keyboard = (navigator as WithKeyboard).virtualKeyboard;
    visual?.addEventListener("resize", update);
    visual?.addEventListener("scroll", update);
    keyboard?.addEventListener("geometrychange", update);
    return () => {
      watch.disconnect();
      visual?.removeEventListener("resize", update);
      visual?.removeEventListener("scroll", update);
      keyboard?.removeEventListener("geometrychange", update);
    };
  }, [layer]);

  /* A keyboard that is known already makes room at the tap instead of after its own slide. */
  useEffect(() => {
    if (!typing || remembered < KEYBOARD_MIN || !window.matchMedia("(pointer: coarse)").matches) return undefined;
    const element = layer.current;
    if (!element || shapeOf(element.clientWidth, element.clientHeight) !== "tall") return undefined;
    expecting.current = remembered;
    read.current();
    const timer = window.setTimeout(() => { expecting.current = 0; read.current(); }, SETTLE_MS);
    return () => { window.clearTimeout(timer); expecting.current = 0; };
  }, [typing, layer]);
  return view;
}
