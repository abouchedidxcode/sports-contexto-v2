"use client";
import { useCallback, useEffect, useLayoutEffect, useState, type RefObject } from "react";
import { OPEN, type Cover } from "./useFrame";
import type { View } from "./shape";

type Place = RefObject<HTMLElement | null>;
/** The three things that take room away from the court. Clippings on the wall lie beside it and do not count. */
export interface Places { strip: Place; dock: Place; column: Place }

const same = (first: Cover, second: Cover): boolean => first.top === second.top && first.right === second.right && first.bottom === second.bottom && first.left === second.left;

/** Measures what the round covers, from where things are laid out and not from where they are flying in this moment. */
export function useCover({ strip, dock, column }: Places, view: View): Cover {
  const [cover, setCover] = useState<Cover>(OPEN);
  const measure = useCallback((): void => {
    const panel = dock.current;
    if (!panel) return;
    const beside = view.shape === "low" && !view.keyboard;
    const next: Cover = {
      top: view.keyboard ? 0 : strip.current?.offsetHeight ?? 0,
      right: beside ? view.width - panel.offsetLeft : column.current ? view.width - column.current.offsetLeft : 0,
      bottom: beside ? 0 : view.height - panel.offsetTop,
      left: 0,
    };
    setCover((last) => (same(last, next) ? last : next));
  }, [strip, dock, column, view]);
  useLayoutEffect(measure, [measure]);
  useEffect(() => {
    const watch = new ResizeObserver(measure);
    for (const place of [strip, dock, column]) if (place.current) watch.observe(place.current);
    return () => watch.disconnect();
  }, [strip, dock, column, measure]);
  return cover;
}
