"use client";
import { useEffect, useState } from "react";
import { shareText } from "@/lib/client/share";
import type { GauntletState } from "@/lib/client/gauntletState";
import type { GauntletInfo } from "@/lib/shared/types";
import { sfx } from "@/lib/client/sfx";
import { ShareActions } from "./ShareActions";

/** The result as plain text, ready to send. Spoiler-free. Image sharing lives in ShareActions. */
export function ShareBox({ info, state, compact = false }: { info: GauntletInfo; state: GauntletState; compact?: boolean }): React.ReactElement {
  const [text, setText] = useState("");
  const [canShare, setCanShare] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  useEffect(() => {
    setText(shareText(info, state, window.location.origin));
    setCanShare(typeof navigator.share === "function");
  }, [info, state]);

  const say = (message: string): void => { setStatus(message); window.setTimeout(() => setStatus(null), 3000); };
  const copy = async (): Promise<void> => {
    sfx.click();
    try { await navigator.clipboard.writeText(text); say("Copied. Paste it anywhere."); } catch { say("Could not copy here. Select the text above instead."); }
  };
  const share = async (): Promise<void> => {
    sfx.click();
    try { await navigator.share({ text }); } catch (error) {
      if ((error as { name?: string }).name !== "AbortError") await copy();
    }
  };

  return (
    <div className="sharebox">
      {!compact && <pre className="share-text" aria-label="Your result as text">{text}</pre>}
      <ShareActions info={info} state={state} text={text} canShare={canShare} onShare={() => void share()} onCopy={() => void copy()} say={say} />
      <p role="status" className="dim sharebox-status">{status ?? ""}</p>
    </div>
  );
}
