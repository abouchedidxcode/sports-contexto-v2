"use client";
import { useLayoutEffect, useRef } from "react";
import type { StageFrame } from "../../contract";
import type { View } from "./shape";

/** How many pixels of the visible part each side of the interface takes. */
export interface Cover { top: number; right: number; bottom: number; left: number }
export const OPEN: Cover = { top: 0, right: 0, bottom: 0, left: 0 };

/** Tells the stage which part of the window is free, only when that really changed. */
export function useFrame(onFrame: (frame: StageFrame) => void, view: View, cover: Cover): void {
  const last = useRef("");
  const { width, full, top, height, keyboard } = view;
  const frame: StageFrame = {
    width, height: full, keyboard,
    top: Math.round(top + cover.top), bottom: Math.round(full - top - height + cover.bottom), left: Math.round(cover.left), right: Math.round(cover.right),
  };
  const key = JSON.stringify(frame);
  useLayoutEffect(() => {
    if (last.current === key || width === 0) return;
    last.current = key;
    onFrame(JSON.parse(key) as StageFrame);
  }, [key, width, onFrame]);
}
