"use client";
import { useLayoutEffect, useRef, useState, type Ref } from "react";
import type { TestId } from "../../contract";
import { fitLines, type Fit } from "./fitLines";

export interface HeadlineProps {
  text: string;
  /** Largest type in CSS pixels for one line, and for each of two. */
  one: number;
  two: number;
  headingRef?: Ref<HTMLHeadingElement>;
  testId?: TestId;
}

/** A name set as large as its column allows, in one line or two, the way a cover is set. */
export function Headline({ text, one, two, headingRef, testId }: HeadlineProps): React.ReactElement {
  const column = useRef<HTMLDivElement>(null);
  const probe = useRef<HTMLSpanElement>(null);
  const [fit, setFit] = useState<Fit>({ lines: [text], size: two * 0.7 });
  useLayoutEffect(() => {
    const [box, ruler] = [column.current, probe.current];
    if (!box || !ruler) return undefined;
    const set = (): void => {
      if (box.clientWidth === 0) return;
      const next = fitLines(text, (line) => { ruler.textContent = line; return ruler.getBoundingClientRect().width / (box.getBoundingClientRect().width / box.offsetWidth || 1); }, { wide: box.clientWidth, one, two });
      ruler.textContent = "";
      setFit((last) => (last.size === next.size && last.lines.join("|") === next.lines.join("|") ? last : next));
    };
    set();
    const watch = new ResizeObserver(set);
    watch.observe(box);
    void document.fonts?.ready.then(set);
    return () => watch.disconnect();
  }, [text, one, two]);
  return (
    <div ref={column} className="cg-headline">
      <h2 ref={headingRef} tabIndex={-1} data-testid={testId} style={{ fontSize: Math.floor(fit.size * 10) / 10 }}>{fit.lines.map((line) => <span key={line}>{line}</span>)}</h2>
      <span ref={probe} className="cg-headline-probe" aria-hidden="true" />
    </div>
  );
}
