"use client";
import { createContext, useContext } from "react";
import { COVER_THEME, type Theme } from "./theme";

export const ThemeContext = createContext<Theme>(COVER_THEME);
export const useTheme = (): Theme => useContext(ThemeContext);
