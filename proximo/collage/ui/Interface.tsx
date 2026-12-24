"use client";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { paletteFor, type InterfaceProps } from "../contract";
import { Final } from "./final/Final";
import { Found } from "./found/Found";
import { Reveal } from "./found/Reveal";
import { HowTo } from "./help/HowTo";
import { viewVars } from "./layout/shape";
import { useSkip } from "./layout/useSkip";
import { useView } from "./layout/useView";
import { Presence } from "./motion/Presence";
import { Menu } from "./pages/Menu";
import { ReviewPage } from "./pages/ReviewPage";
import { StatsPage } from "./pages/StatsPage";
import { ToolsContext, type Tools } from "./parts/tools";
import { useSteady } from "./parts/useSteady";
import { Round } from "./round/Round";
import { Switches } from "./round/Switches";
import { themeOf } from "./theme/theme";
import { Themed } from "./theme/Themed";
import { Title } from "./title/Title";
import "./styles/index.css";

const LEAVE_MS = 240;
/** The sheet of a round is large and falls a little longer. */
const FALL_MS = 320;

/** Everything the player reads and touches: real words on paper, lying on top of the stage. */
export function Interface({ view, actions, sound, onFrame }: InterfaceProps): React.ReactElement {
  const layer = useRef<HTMLDivElement>(null);
  const air = useRef<HTMLDivElement>(null);
  const [typing, setTyping] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const { screen, muted } = view;
  const seen = useView(layer, typing && screen === "round");
  const steady = useSteady(actions);
  const steadySound = useSteady({ play: sound.play });
  const tools = useMemo((): Tools => ({ actions: steady, play: steadySound.play, air }), [steady, steadySound]);
  const openMenu = useCallback((): void => setMenuOpen(true), []);
  const closeMenu = useCallback((): void => setMenuOpen(false), []);
  useEffect(() => { steady.pageOver(menuOpen); }, [menuOpen, steady]);
  /* Whoever is found gets the whole window at once: the keyboard goes in the same moment as the sheet. */
  useLayoutEffect(() => {
    if (screen === "round") return;
    if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur();
    setTyping(false);
  }, [screen]);
  useSkip(screen === "reveal" || view.entering, steady.skip, screen === "reveal");
  const theme = themeOf(paletteFor(screen === "title" ? 0 : view.meta.index));
  /* The strip along the top of a phone needs the corner, so the switches hang below it for as long as a round is played. */
  const below = screen === "round" && seen.shape !== "wide";
  const page = { view, seen, onFrame };
  return (
    <ToolsContext.Provider value={tools}>
      <div ref={layer} className={`cg-ui${view.calm ? " cg-calm" : ""}`} data-shape={seen.shape}>
        <Presence show={screen === "title"} ms={LEAVE_MS}><Themed theme={theme}><Title {...page} /></Themed></Presence>
        <Presence show={screen === "round"} ms={FALL_MS}>
          <Themed theme={theme}><Round key={`${view.mode}:${view.meta.index}`} {...page} onTyping={setTyping} /></Themed>
        </Presence>
        <Presence show={screen === "reveal"} ms={0}><Themed theme={theme}><Reveal {...page} /></Themed></Presence>
        <Presence show={screen === "found"} ms={LEAVE_MS}><Themed theme={theme}><Found key={view.meta.index} {...page} idle={menuOpen} /></Themed></Presence>
        <Presence show={screen === "final"} ms={LEAVE_MS}><Themed theme={theme}><Final {...page} /></Themed></Presence>
        <Themed theme={theme}>
          <div className="cg-corner" data-below={below || undefined} data-keyboard={seen.keyboard || undefined} style={viewVars(seen)}><Switches muted={muted} menuOpen={menuOpen} onMenu={openMenu} /></div>
          <Menu open={menuOpen} onTitle={screen === "title"} onClose={closeMenu} />
          <HowTo help={view.help} />
          <StatsPage open={view.statsOpen} stats={view.stats} />
          <ReviewPage rounds={view.state.rounds} index={view.reviewing} />
          <div ref={air} className="cg-flights" />
        </Themed>
      </div>
    </ToolsContext.Provider>
  );
}
