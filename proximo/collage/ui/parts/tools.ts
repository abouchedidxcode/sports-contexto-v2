"use client";
import { createContext, useContext, type RefObject } from "react";
import type { Cue, CueOptions, GameActions } from "../../contract";

/** What every part of the interface may reach for, the same objects for as long as the page is open. */
export interface Tools {
  actions: GameActions;
  play: (cue: Cue, options?: CueOptions) => void;
  /** Lies over everything and lets every touch through. For things that fly. */
  air: RefObject<HTMLDivElement | null>;
}

const nothing = (): void => undefined;
export const ToolsContext = createContext<Tools>({ actions: {} as GameActions, play: nothing, air: { current: null } });
export const useTools = (): Tools => useContext(ToolsContext);
