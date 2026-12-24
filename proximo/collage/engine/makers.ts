import type { CreateFigureFactory } from "../contract";
import { createFigureFactory as sculpted } from "../figure-a";
import { createFigureFactory as printed } from "../figure-b";
import { createFigureFactory as inked } from "../figure-c";

/**
 * Where bodies and movement come from. Three people drew the same seven players in their own way and the owner sees all three
 * (docs/DECISIONS.md). `?style=1`, `2` or `3` in the address puts one of them on the stage. Without it the inked one plays.
 * This file is the only place that changes with the choice, and the other two leave with it.
 */
const STYLES: Readonly<Record<string, CreateFigureFactory>> = { "1": sculpted, "2": printed, "3": inked };

const asked = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("style");

export const createFigures: CreateFigureFactory = STYLES[asked ?? "3"] ?? inked;
export { createMoves } from "../moves";
