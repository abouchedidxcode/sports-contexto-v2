"use client";
import { useEffect, useRef } from "react";

/**
 * Compact-layout pass confirmation: a small modal in the top layer, so it cannot be pushed, clipped or hidden by the scrolling
 * content or the dock. Native <dialog> gives role=dialog, aria-modal, a focus trap and Escape; a tap on the backdrop cancels.
 */
export function PassDialog({ open, onKeep, onConfirm }: { open: boolean; onKeep: () => void; onConfirm: () => void }): React.ReactElement {
  const ref = useRef<HTMLDialogElement>(null);
  const keep = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) { dialog.showModal(); keep.current?.focus({ preventScroll: true }); }
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="pass-dialog"
      aria-label="Pass this player"
      aria-modal="true"
      onCancel={(event) => { event.preventDefault(); onKeep(); }}
      onClick={(event) => { if (event.target === ref.current) onKeep(); }}
      onKeyDown={(event) => {
        if (event.key !== "Tab") return;
        const buttons = [...(ref.current?.querySelectorAll<HTMLButtonElement>("button") ?? [])];
        const first = buttons[0];
        const last = buttons[buttons.length - 1];
        if (!first || !last) return;
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }}
    >
      <div className="pass-body">
        <p className="pass-q">Pass this player for 0 points?</p>
        <p className="pass-sub">You will see who it was, then move on.</p>
        <div className="pass-actions">
          <button ref={keep} type="button" className="btn small" onClick={onKeep}>Keep playing</button>
          <button type="button" className="btn small quiet" onClick={onConfirm}>Yes, reveal</button>
        </div>
      </div>
    </dialog>
  );
}
