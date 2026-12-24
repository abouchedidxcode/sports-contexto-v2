"use client";
import { useCallback, useEffect, useLayoutEffect, useState, type RefObject } from "react";
import { OPEN, type Cover } from "./useFrame";
import type { View } from "./shape";

type Place = RefObject<HTMLElement | null>;
/** The things that take room away from the stage: what hangs above, whatever hangs from that, the sheet below. Clippings on the wall do not count. */
export interface Places { strip?: Place; hung?: Place; dock: Place }

/** Lower edge of something, from where it is laid out in the page. */
function bottomOf(place: Place | undefined): number {
  let box = place?.current ?? null;
  let bottom = box?.offsetHeight ?? 0;
  for (; box && !box.matches(".cg-round"); box = box.offsetParent as HTMLElement | null) bottom += box.offsetTop;
  return bottom;
}

const same = (first: Cover, second: Cover): boolean => first.top === second.top && first.right === second.right && first.bottom === second.bottom && first.left === second.left;

/** Measures what a screen covers, from where things are laid out and not from where they are flying in this moment. `beside`: the sheet stands to the right of the stage instead of below it. */
export function useCover({ strip, hung, dock }: Places, view: View, beside = view.shape === "low" && !view.keyboard): Cover {
  const [cover, setCover] = useState<Cover>(OPEN);
  const measure = useCallback((): void => {
    const panel = dock.current;
    if (!panel) return;
    const next: Cover = {
      top: view.keyboard ? 0 : Math.max(bottomOf(strip), bottomOf(hung)),
      right: beside ? view.width - panel.offsetLeft : 0,
      bottom: beside ? 0 : view.height - panel.offsetTop,
      left: 0,
    };
    setCover((last) => (same(last, next) ? last : next));
  }, [strip, hung, dock, view, beside]);
  useLayoutEffect(measure, [measure]);
  useEffect(() => {
    const watch = new ResizeObserver(measure);
    for (const place of [strip, hung, dock]) if (place?.current) watch.observe(place.current);
    return () => watch.disconnect();
  }, [strip, hung, dock, measure]);
  return cover;
}
