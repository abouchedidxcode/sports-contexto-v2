"use client";
import { formatPoints } from "@/lib/shared/format";
import { useEffect, useRef } from "react";
import type { Stats } from "@/lib/client/stats";

export function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }): React.ReactElement {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog ref={ref} aria-label={title} onClose={onClose} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="sheet">
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="btn small close" onClick={onClose} aria-label={`Close ${title}`}>Close</button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function StatsDialog({ open, onClose, stats }: { open: boolean; onClose: () => void; stats: Stats }): React.ReactElement {
  const average = stats.scored ? Math.round(stats.totalScore / stats.scored) : 0;
  const grades = Object.entries(stats.grades);
  return (
    <Dialog open={open} onClose={onClose} title="Your stats">
      <div className="stat-grid">
        <div><b>{stats.completed}</b><span>Chains</span></div>
        <div><b>{stats.streak}</b><span>Daily streak</span></div>
        <div><b>{formatPoints(stats.bestScore)}</b><span>Best score</span></div>
        <div><b>{formatPoints(average)}</b><span>Average</span></div>
      </div>
      {grades.length > 0 && <p>{grades.map(([name, n]) => `${name} x${n}`).join(" · ")}</p>}
      <p className="dim" style={{ fontSize: 14, marginTop: 8 }}>Daily chains only. Random chains do not count. Stats live on this device only.</p>
    </Dialog>
  );
}
