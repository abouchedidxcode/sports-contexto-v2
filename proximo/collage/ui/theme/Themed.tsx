"use client";
import type { ReactNode } from "react";
import { ThemeContext } from "./ThemeContext";
import { themeVars, type Theme } from "./theme";

/** Everything inside is printed in this palette, also while it is on its way out and the next page has other colours. */
export function Themed({ theme, children }: { theme: Theme; children: ReactNode }): React.ReactElement {
  return <ThemeContext.Provider value={theme}><div className="cg-theme" style={themeVars(theme)}>{children}</div></ThemeContext.Provider>;
}
