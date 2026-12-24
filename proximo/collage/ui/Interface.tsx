"use client";
import { useCallback, useMemo, useRef, useState } from "react";
import { paletteFor, type InterfaceProps } from "../contract";
import { useView } from "./layout/useView";
import { HowTo } from "./help/HowTo";
import { Presence } from "./motion/Presence";
import { Menu } from "./pages/Menu";
import { StatsPage } from "./pages/StatsPage";
import { ToolsContext, type Tools } from "./parts/tools";
import { useSteady } from "./parts/useSteady";
import { Round } from "./round/Round";
import { themeOf } from "./theme/theme";
import { Themed } from "./theme/Themed";
import { Title } from "./title/Title";
import "./styles/index.css";

/** Everything the player reads and touches: real words on paper, lying on top of the stage. */
export function Interface({ view, actions, sound, onFrame }: InterfaceProps): React.ReactElement {
  const layer = useRef<HTMLDivElement>(null);
  const air = useRef<HTMLDivElement>(null);
  const [typing, setTyping] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const seen = useView(layer, typing);
  const steady = useSteady(actions);
  const steadySound = useSteady({ play: sound.play });
  const tools = useMemo((): Tools => ({ actions: steady, play: steadySound.play, air }), [steady, steadySound]);
  const openMenu = useCallback((): void => setMenuOpen(true), []);
  const closeMenu = useCallback((): void => setMenuOpen(false), []);
  const theme = themeOf(paletteFor(view.screen === "title" ? 0 : view.meta.index));
  const place = { "--view-top": `${seen.top}px`, "--view-height": `${seen.height}px` } as React.CSSProperties;
  return (
    <ToolsContext.Provider value={tools}>
      <div ref={layer} className={`cg-ui${view.calm ? " cg-calm" : ""}`} data-shape={seen.shape} data-keyboard={seen.keyboard || undefined} data-typing={typing || undefined} style={place}>
        <Presence show={view.screen === "title"} ms={240}>
          <Themed theme={theme}><Title view={view} seen={seen} onFrame={onFrame} menuOpen={menuOpen} onMenu={openMenu} /></Themed>
        </Presence>
        <Presence show={view.screen === "round"} ms={240}>
          <Themed theme={theme}>
            <Round key={`${view.mode}:${view.meta.index}`} view={view} seen={seen} onFrame={onFrame} onTyping={setTyping} menuOpen={menuOpen} onMenu={openMenu} />
          </Themed>
        </Presence>
        <Themed theme={theme}>
          <Menu open={menuOpen} onTitle={view.screen === "title"} onClose={closeMenu} />
          <HowTo help={view.help} />
          <StatsPage open={view.statsOpen} stats={view.stats} />
          <div ref={air} className="cg-flights" />
        </Themed>
      </div>
    </ToolsContext.Provider>
  );
}
