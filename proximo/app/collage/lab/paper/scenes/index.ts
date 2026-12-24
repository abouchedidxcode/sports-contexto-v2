import type { BenchScene } from "../bench";
import { figures } from "./figures";
import { rip } from "./rip";
import { sheets } from "./sheets";
import { words } from "./words";

export const SCENES: Record<string, BenchScene> = { figures, rip, sheets, words };
