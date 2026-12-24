import type { BenchScene } from "../bench";
import { figures } from "./figures";
import { rip } from "./rip";
import { words } from "./words";

export const SCENES: Record<string, BenchScene> = { figures, rip, words };
