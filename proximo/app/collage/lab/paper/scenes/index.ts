import type { BenchScene } from "../bench";
import { bursts } from "./bursts";
import { figures } from "./figures";
import { rip } from "./rip";
import { sheets } from "./sheets";
import { words } from "./words";

export const SCENES: Record<string, BenchScene> = { figures, rip, sheets, words, bursts };
