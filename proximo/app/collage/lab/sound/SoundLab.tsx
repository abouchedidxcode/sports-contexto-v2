"use client";
import { useEffect } from "react";
import { packed, renderReel } from "@/collage/audio/lab/offline";
import { REELS } from "@/collage/audio/lab/reels";
import { supplier } from "@/collage/audio/live/supply";
import { createShelf } from "@/collage/audio/shelf/shelf";

interface Rendered { rate: number; seconds: number; audio: string; cues: readonly (readonly [number, string])[] }
declare global { interface Window { __soundLab?: { reels: readonly string[]; render(name: string, seed?: number, only?: readonly string[]): Promise<Rendered> } } }

export function SoundLab(): React.ReactElement {
  useEffect(() => {
    const shelf = createShelf(supplier);
    window.__soundLab = {
      reels: Object.keys(REELS),
      async render(name, seed, only) {
        const make = REELS[name];
        if (!make) throw new Error(`No reel called ${name}`);
        const { seconds, moments } = make();
        const buffer = await renderReel(shelf, seconds, moments, seed, only?.length ? (who) => only.includes(who) : undefined);
        return { rate: buffer.sampleRate, seconds, audio: packed(buffer), cues: [...moments].sort((one, two) => one.at - two.at).map(({ at, what }) => [at, what] as const) };
      },
    };
    return () => { delete window.__soundLab; };
  }, []);
  return <main style={{ padding: 16, font: "14px system-ui" }}>Sound lab</main>;
}
