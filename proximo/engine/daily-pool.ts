import pool from "../data/pack/daily-pool.json";
import type { BandChange } from "./chain";

/**
 * The recognizable-player pool (D54): 450 players in seven bands, best known first, leaning to the Kobe and LeBron era.
 * Daily puzzles use it from `fromDay` on; random chains use it at once. Built by pipeline/daily-pool.ts.
 * Never edit `bands` or `fromDay` once that day has been played: it would rewrite puzzles people already finished.
 */
export const DAILY_POOL: BandChange = pool;
