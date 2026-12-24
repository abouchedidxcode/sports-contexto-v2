import fs from "node:fs";
import path from "node:path";
import { DEFAULT_EPOCH, dayNumber, etDate } from "@/engine/schedule";
import { loadUniverse } from "@/engine/load";
import { command, storeConfigured } from "./store";

export interface Health {
  puzzleNumber: number;
  date: string;
  epoch: string;
  bandsVersion: string;
  poolVersion: string;
  packVersion: string;
  counts: { players: number; guessable: number; answerPool: number; body: number; draft: number; avg: number };
  store: "not configured" | "connected" | "unreachable";
  env: { name: string; present: boolean }[];
  commit: string | null;
}

const readJson = <T,>(file: string): T => JSON.parse(fs.readFileSync(path.join(process.cwd(), file), "utf8")) as T;
const present = (name: string): boolean => Boolean(process.env[name]);

/** Cheap checks only: it never replays chains, so a cold start stays fast. Env values are reported as present or absent, never shown. */
export async function loadHealth(now: Date = new Date()): Promise<Health> {
  const date = etDate(now);
  const epoch = process.env["PROXIMO_EPOCH"] ?? DEFAULT_EPOCH;
  const universe = loadUniverse();
  const players = universe.players;
  const pools = readJson<{ version: string; tiers: Record<string, string[]> }>("data/pack/answer-pools.json");
  const bands = readJson<{ version: string }>("data/pack/gauntlet-bands.json");
  const guessable = players.filter((player) => player.guessable);
  const store = storeConfigured() ? ((await command(["PING"])) === "PONG" ? "connected" : "unreachable") : "not configured";
  return {
    puzzleNumber: Math.max(0, dayNumber(date)),
    date,
    epoch,
    bandsVersion: bands.version,
    poolVersion: pools.version,
    packVersion: universe.pack.version,
    counts: {
      players: players.length,
      guessable: guessable.length,
      answerPool: Object.values(pools.tiers).reduce((sum, ids) => sum + ids.length, 0),
      body: guessable.filter((player) => player.body).length,
      draft: guessable.filter((player) => player.draft).length,
      avg: guessable.filter((player) => player.avg).length,
    },
    store,
    env: [
      "PROXIMO_SECRET",
      "ADMIN_TOKEN",
      "UPSTASH_REDIS_REST_URL",
      "UPSTASH_REDIS_REST_TOKEN",
      "KV_REST_API_URL",
      "KV_REST_API_TOKEN",
    ].map((name) => ({ name, present: present(name) })),
    commit: process.env["VERCEL_GIT_COMMIT_SHA"]?.slice(0, 7) ?? null,
  };
}
