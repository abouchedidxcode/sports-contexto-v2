"use client";
import { useEffect, useRef, useState } from "react";

/** Clue text capped at three lines; a quiet "more" appears only when the text would not fit. */
export function ClampText({ children }: { children: React.ReactNode }): React.ReactElement {
  const ref = useRef<HTMLSpanElement>(null);
  const [over, setOver] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || open) return undefined;
    const check = (): void => setOver(el.scrollHeight > el.clientHeight + 1);
    check();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(check);
    observer?.observe(el);
    return () => observer?.disconnect();
  }, [open]);
  return (
    <>
      <span ref={ref} className={`clamp${open ? " open" : ""}`}>{children}</span>
      {(over || open) && <button type="button" className="clamp-more" aria-expanded={open} onClick={() => setOpen((value) => !value)}>{open ? "less" : "more"}</button>}
    </>
  );
}
