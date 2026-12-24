"use client";
import { useEffect, useRef, useState } from "react";
import type { GauntletState } from "@/lib/client/gauntletState";
import { shareText } from "@/lib/client/share";
import { slideData } from "@/lib/client/shareImage";
import { shareOrSaveImage } from "@/lib/client/shareImageBrowser";
import type { GauntletInfo } from "@/lib/shared/types";

export interface Share {
  text: string;
  /** The device has a share sheet. Without one the score is copied. */
  canShare: boolean;
  status: string;
  /** Copying did not work, so the text has to be on the page. */
  readable: boolean;
  busy: boolean;
  score: () => void;
  copy: () => void;
  image: () => void;
}

const SAID_MS = 3_000;
const NO_IMAGE = "Could not make the image here. Share the score instead.";

/** Sending the result to somebody: as text or as a picture, with the current game's words for every outcome. */
export function useShare(info: GauntletInfo, state: GauntletState): Share {
  const [text, setText] = useState("");
  const [canShare, setCanShare] = useState(false);
  const [status, setStatus] = useState("");
  const [readable, setReadable] = useState(false);
  const [busy, setBusy] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => {
    setText(shareText(info, state, window.location.origin));
    setCanShare(typeof navigator.share === "function");
  }, [info, state]);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const say = (message: string, lasting = false): void => {
    setStatus(message);
    window.clearTimeout(timer.current);
    if (!lasting) timer.current = window.setTimeout(() => setStatus(""), SAID_MS);
  };
  const copy = async (): Promise<void> => {
    try { await navigator.clipboard.writeText(text); say("Copied. Paste it anywhere."); } catch { setReadable(true); say("Could not copy here. Select the text above instead.", true); }
  };
  const share = async (): Promise<void> => {
    try { await navigator.share({ text }); } catch (error) { if ((error as { name?: string }).name !== "AbortError") await copy(); }
  };
  const image = async (): Promise<void> => {
    setBusy(true);
    try {
      const name = `proximo-hoops-${info.number !== null && info.number > 0 ? info.number : "chain"}.png`;
      const outcome = await shareOrSaveImage(slideData(info, state, window.location.origin), name, text);
      if (outcome === "saved") say("Saved. Post it to your story.");
      else if (outcome === "unavailable") say(NO_IMAGE);
    } catch { say(NO_IMAGE); } finally { setBusy(false); }
  };
  return { text, canShare, status, readable, busy, score: () => void (canShare ? share() : copy()), copy: () => void copy(), image: () => void image() };
}
