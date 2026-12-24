"use client";
import { useEffect, useState } from "react";
import { KitSheet } from "./KitSheet";
import { paletteFor } from "@/collage/contract";
import { themeOf, themeVars } from "@/collage/ui/theme/theme";
import { ThemeContext } from "@/collage/ui/theme/ThemeContext";
import "@/collage/ui/styles/index.css";

export function UiLab(): React.ReactElement | null {
  const [query, setQuery] = useState<URLSearchParams | null>(null);
  useEffect(() => setQuery(new URLSearchParams(window.location.search)), []);
  if (!query) return null;
  const theme = themeOf(paletteFor(Number(query.get("palette") ?? 0)));
  return (
    <div className="cg">
      <ThemeContext.Provider value={theme}>
        <div className="cg-ui" style={{ ...themeVars(theme), background: "#1b1917", overflow: "auto" }}><KitSheet /></div>
      </ThemeContext.Provider>
    </div>
  );
}
