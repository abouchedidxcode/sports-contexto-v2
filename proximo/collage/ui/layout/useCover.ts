"use client";
import { useCallback, useEffect, useLayoutEffect, useState, type RefObject } from "react";
import { OPEN, type Cover } from "./useFrame";
import type { View } from "./shape";

type Place = RefObject<HTMLElement | null>;
/** The things that take room away from the stage: what hangs above, the sheet below, a column on the right. Clippings on the wall do not count. */
export interface Places { strip?: Place; dock: Place; column?: Place }

const same = (first: Cover, second: Cover): boolean => first.top === second.top && first.right === second.right && first.bottom === second.bottom && first.left === second.left;

/** Measures what a screen covers, from where things are laid out and not from where they are flying in this moment. `beside`: the sheet stands to the right of the stage instead of below it. */
export function useCover({ strip, dock, column }: Places, view: View, beside = view.shape === "low" && !view.keyboard): Cover {
  const [cover, setCover] = useState<Cover>(OPEN);
  const measure = useCallback((): void => {
    const panel = dock.current;
    if (!panel) return;
    const next: Cover = {
      top: view.keyboard || !strip?.current ? 0 : strip.current.offsetTop + strip.current.offsetHeight,
      right: beside ? view.width - panel.offsetLeft : column?.current ? view.width - column.current.offsetLeft : 0,
      bottom: beside ? 0 : view.height - panel.offsetTop,
      left: 0,
    };
    setCover((last) => (same(last, next) ? last : next));
  }, [strip, dock, column, view, beside]);
  useLayoutEffect(measure, [measure]);
  useEffect(() => {
    const watch = new ResizeObserver(measure);
    for (const place of [strip, dock, column]) if (place?.current) watch.observe(place.current);
    return () => watch.disconnect();
  }, [strip, dock, column, measure]);
  return cover;
}
