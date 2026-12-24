/* QA helper: print shared stints and ledger rows for two names. npx tsx docs/launch-readiness/scripts/pair.ts "A" "B" */
import fs from "node:fs";
import { loadUniverse } from "../../../engine/load";
import { sharedStints } from "../../../engine/explain";
import type { Player } from "../../../engine/types";
const u = loadUniverse(process.cwd());
const [na, nb] = process.argv.slice(2) as [string, string];
const a = u.players[u.findByName(na)] as Player, b = u.players[u.findByName(nb)] as Player;
const ledger = JSON.parse(fs.readFileSync("data/raw/ledger.json", "utf8")) as [number, string, number, string, string, number][];
const rowsOf = (p: Player): string => ledger.filter((r) => String(r[0]) === p.nbaId).map((r) => `${r[2]}:${r[3]}`).join(" ");
const edge = u.teammates[u.indexById.get(a.id) as number]?.get(u.indexById.get(b.id) as number);
process.stdout.write(`${a.name} nbaId=${a.nbaId} stints=${a.stints.map((s) => s.join(":")).join(" ")}\nledger=${rowsOf(a)}\n${b.name} nbaId=${b.nbaId} stints=${b.stints.map((s) => s.join(":")).join(" ")}\nledger=${rowsOf(b)}\nshared=${JSON.stringify([...sharedStints(a, b)])}\nedge=${JSON.stringify(edge)}\n`);
