import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { dailyChain } from "../../engine/chain";
import { DAILY_POOL } from "../../engine/daily-pool";
import type { BandFile, Hash32 } from "../../engine/gauntlet";
import { Universe } from "../../engine/similarity";
import { loadInputs } from "../validate/load";
import { DEV_SECRET } from "../validate/schedule";

/**
 * Prints a short hash of the daily chains for days 1..N (default 120) under the public dev secret and the committed bands.
 * A data refresh that only touches display fields must leave this value unchanged. It never reads PROXIMO_SECRET.
 *
 * npm run data:fingerprint [-- --days=120]
 */
const hmac = (key: string): Hash32 => (text) => crypto.createHmac("sha256", key).update(text).digest().readUInt32BE(0);

function main(): number {
  const root = path.resolve(__dirname, "../..");
  const daysArg = process.argv.find((a) => a.startsWith("--days="))?.split("=")[1];
  const days = Number(daysArg ?? 120);
  const inp = loadInputs(root);
  const universe = new Universe(inp.pack);
  const bands = JSON.parse(fs.readFileSync(path.join(root, "data/pack/gauntlet-bands.json"), "utf8")) as BandFile;
  const hash = hmac(DEV_SECRET);
  const digest = crypto.createHash("sha256");
  for (let day = 1; day <= days; day++) digest.update(`${day}:${dailyChain(universe, bands.bands, day, `${DEV_SECRET}:${bands.version}`, hash, DAILY_POOL).join(",")}\n`);
  process.stdout.write(`chains days 1-${days} bands ${bands.version} fingerprint ${digest.digest("hex").slice(0, 16)}\n`);
  return 0;
}

process.exitCode = main();
