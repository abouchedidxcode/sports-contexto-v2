"use client";
import { useEffect, useState } from "react";
import { needsNotice, readConsent, saveConsent, type ConsentChoice } from "@/lib/client/ga";

/** One quiet strip for European visitors who have not chosen yet. Everyone else never sees it. */
export function AnalyticsNotice(): React.ReactElement | null {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? "";
    setOpen(readConsent() === null && needsNotice(zone));
  }, []);
  if (!open) return null;
  const choose = (choice: ConsentChoice): void => { saveConsent(choice); setOpen(false); };
  return (
    <section className="consent" role="region" aria-label="Analytics choice">
      <p>Allow anonymous analytics cookies? They show us how the game is found. <a href="/legal">Details</a></p>
      <div className="consent-actions">
        <button type="button" className="consent-btn" onClick={() => choose("denied")}>No thanks</button>
        <button type="button" className="consent-btn consent-yes" onClick={() => choose("granted")}>Allow</button>
      </div>
    </section>
  );
}
