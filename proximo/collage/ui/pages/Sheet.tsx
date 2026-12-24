"use client";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

export interface SheetProps {
  open: boolean;
  label: string;
  onClose: () => void;
  children: ReactNode;
  /** Where it comes from, and where it goes back to. */
  from?: "bottom" | "middle" | "top" | "right";
  className?: string;
  testId?: string;
  onKeyDown?: (event: React.KeyboardEvent) => void;
  /** Takes the focus when it opens. Otherwise the first control does. */
  first?: React.RefObject<HTMLElement | null>;
}

const LEAVE_MS = 170;

/** A page laid over the game: a real dialog that keeps the focus, closes on Escape and on a tap beside it, and gives the focus back. */
export function Sheet({ open, label, onClose, children, from = "middle", className, testId, onKeyDown, first }: SheetProps): React.ReactElement {
  const dialog = useRef<HTMLDialogElement>(null);
  const kept = useRef<ReactNode>(null);
  const [alive, setAlive] = useState(open);
  if (open) kept.current = children;
  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return undefined;
    if (open) {
      setAlive(true);
      element.inert = false;
      delete element.dataset["leaving"];
      if (!element.open) element.showModal();
      (first?.current ?? element).focus({ preventScroll: true });
      return undefined;
    }
    if (!element.open) return undefined;
    /* Focus, keys and touches go back to the game in the same moment. Only the picture of the page takes a little longer to leave. */
    element.dataset["leaving"] = "";
    element.inert = true;
    element.close();
    const timer = window.setTimeout(() => { delete element.dataset["leaving"]; kept.current = null; setAlive(false); }, LEAVE_MS);
    return () => window.clearTimeout(timer);
  }, [open, first]);

  const trap = (event: React.KeyboardEvent<HTMLDialogElement>): void => {
    onKeyDown?.(event);
    if (event.key !== "Tab") return;
    const stops = [...event.currentTarget.querySelectorAll<HTMLElement>("button:not(:disabled), a[href], input, [tabindex='0']")].filter((stop) => stop.offsetParent !== null);
    const [start, end] = [stops[0], stops[stops.length - 1]];
    if (!start || !end) return;
    const at = document.activeElement;
    if (event.shiftKey && (at === start || at === event.currentTarget)) { event.preventDefault(); end.focus(); }
    else if (!event.shiftKey && at === end) { event.preventDefault(); start.focus(); }
  };
  return (
    <dialog ref={dialog} tabIndex={-1} aria-label={label} aria-modal="true" className={`cg-sheet from-${from}${className ? ` ${className}` : ""}`} data-testid={testId}
      onCancel={(event) => { event.preventDefault(); onClose(); }} onKeyDown={trap}>
      <div className="cg-sheet-room" onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>{(open || alive) && kept.current}</div>
    </dialog>
  );
}
