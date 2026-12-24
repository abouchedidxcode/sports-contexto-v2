"use client";
import { useEffect, useMemo, useState } from "react";
import { paletteFor, type Sound, type StageFrame } from "@/collage/contract";
import { Interface } from "@/collage/ui/Interface";
import { PretendKeyboard } from "@/collage/ui/layout/useView";
import { Themed } from "@/collage/ui/theme/Themed";
import { themeOf } from "@/collage/ui/theme/theme";
import "@/collage/ui/styles/index.css";
import { KitSheet } from "./KitSheet";
import { LabCourt } from "./LabCourt";
import { useSample } from "./useSample";

const nothing = (): void => undefined;
const SILENCE: Sound = { play: nothing, music: nothing, unlock: () => Promise.resolve(), setMuted: nothing, dispose: nothing } as unknown as Sound;

function Playing({ query }: { query: URLSearchParams }): React.ReactElement {
  const { view, actions } = useSample(query);
  const [frame, setFrame] = useState<StageFrame | null>(null);
  const keyboard = Number(query.get("kb") ?? 0);
  return (
    <div className="cg">
      {query.get("bare") !== "1" && <LabCourt round={view.screen === "title" ? 0 : view.meta.index} />}
      <PretendKeyboard.Provider value={keyboard}>
        <Interface view={view} actions={actions} sound={SILENCE} onFrame={setFrame} />
      </PretendKeyboard.Provider>
      {frame && query.get("frame") === "1" && <div style={{ position: "absolute", top: frame.top, right: frame.right, bottom: frame.bottom, left: frame.left, border: "2px dashed #00e5ff", pointerEvents: "none" }} />}
      {frame?.keyboard && <div data-lab="keyboard" style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: keyboard, background: "#2c2c2e", color: "#9a9aa0", display: "grid", placeItems: "center", font: "15px system-ui" }}>keyboard</div>}
    </div>
  );
}

/** Everything is chosen by the address, see `samples.ts`. `?screen=kit` shows the papers. */
export function UiLab(): React.ReactElement | null {
  const [query, setQuery] = useState<URLSearchParams | null>(null);
  useEffect(() => setQuery(new URLSearchParams(window.location.search)), []);
  const theme = useMemo(() => themeOf(paletteFor(Number(query?.get("palette") ?? 0))), [query]);
  if (!query) return null;
  if (query.get("screen") !== "kit") return <Playing query={query} />;
  return <div className="cg"><Themed theme={theme}><div className="cg-ui" style={{ background: "#1b1917", overflow: "auto" }}><KitSheet /></div></Themed></div>;
}
