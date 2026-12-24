"use client";
import { useState } from "react";
import { shareOrSaveImage } from "@/lib/client/shareImageBrowser";
import { slideData } from "@/lib/client/shareImage";
import type { GauntletState } from "@/lib/client/gauntletState";
import type { GauntletInfo } from "@/lib/shared/types";
import { sfx } from "@/lib/client/sfx";

interface Props {
  info: GauntletInfo;
  state: GauntletState;
  text: string;
  canShare: boolean;
  onShare: () => void;
  onCopy: () => void;
  say: (message: string) => void;
}

/** Share score (or Copy score), Share image, and a quiet Copy when a share sheet exists. */
export function ShareActions({ info, state, text, canShare, onShare, onCopy, say }: Props): React.ReactElement {
  const [busy, setBusy] = useState(false);
  const shareImage = async (): Promise<void> => {
    sfx.click();
    setBusy(true);
    try {
      const filename = `proximo-hoops-${info.number !== null && info.number > 0 ? info.number : "chain"}.png`;
      const outcome = await shareOrSaveImage(slideData(info, state, window.location.origin), filename, text);
      if (outcome === "saved") say("Saved. Post it to your story.");
      else if (outcome === "unavailable") say("Could not make the image here. Share the score instead.");
    } catch {
      say("Could not make the image here. Share the score instead.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="actions">
      <button className="btn go big" onClick={canShare ? onShare : onCopy}>{canShare ? "Share score" : "Copy score"}</button>
      <button className="btn big" disabled={busy} onClick={() => void shareImage()}>Share image</button>
      {canShare ? <button className="btn small quiet" onClick={onCopy}>Copy</button> : null}
    </div>
  );
}
