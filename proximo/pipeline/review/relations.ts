import type { Context, Joined } from "./context";
import type { Claim } from "./types";
import { hintSlot, isRecent, noticeability } from "./shared";
import { nameKey } from "../lib/text";
import type { Player } from "../../engine/types";
import fs from "node:fs";
import path from "node:path";
import { ROOT } from "./context";

export function familyClaims(ctx: Context): Claim[] {
  const out: Claim[] = [];
  const byIdx = new Map(ctx.joined.map((j) => [j.idx, j]));
  for (const [a, b, rel] of ctx.u.pack.family) {
    const pa = ctx.u.players[a] as Player;
    const pb = ctx.u.players[b] as Player;
    const legacyKey = [pa.legacyIds[0] ?? "", pb.legacyIds[0] ?? ""].sort().join("|");
    const fromLegacy = ctx.legacyFamily.has(legacyKey);
    const ja = byIdx.get(a);
    const jb = byIdx.get(b);
    const slotA = ja ? hintSlot(ctx, ja, "family").text : "(not an editorial-honors player)";
    const slotB = jb ? hintSlot(ctx, jb, "family").text : "(not an editorial-honors player)";
    const [elder, younger] = pa.debut <= pb.debut ? [pa, pb] : [pb, pa];
    const overlap = ctx.u.teammates[a]?.get(b)?.seasons ?? 0;
    const impossible = rel === "father_son" && younger.debut - elder.debut < 12;
    const shared = nameKey(pa.name).split(" ").some((t) => t.length >= 4 && nameKey(pb.name).split(" ").includes(t));
    const claimed = `${elder.name} / ${younger.name}: ${rel}`;
    out.push({
      player: `${pa.name} + ${pb.name}`, playerId: `${pa.id}+${pb.id}`, field: `family (${fromLegacy ? "legacy family.json" : "editorial family.tsv"})`, claimed,
      shown: `chain spine/chord link 'Is X's ${rel === "brothers" ? "brother" : rel === "father_son" ? "father/son" : "family member"}' (strength 100, starts a round); explain 'Brothers/Father and son/Related'; hint when answer = ${pa.name}: ${slotA}; when answer = ${pb.name}: ${slotB}${shared ? "; shared surname: hint falls back to a descriptor built from the relative's honors" : ""}`,
      corroborated: impossible ? "no" : "n-a",
      evidence: `${rel === "father_son" ? `debut gap ${younger.debut - elder.debut}y (${elder.debut} vs ${younger.debut})` : `debuts ${elder.debut} and ${younger.debut}`}${overlap ? `; ${overlap} shared roster seasons in pack` : ""}${impossible ? "; IMPLAUSIBLE gap" : ""}${rel === "other" || rel === "cousins" ? "; vague relation word" : ""}`,
      checklist: `Wikipedia/Basketball-Reference family notes for both: confirm relation '${rel}', direction (who is the parent), and that both are the intended same-name players${shared ? " (namesake disambiguation by debut year)" : ""}`,
      score: Math.round(78 + Math.max(noticeability(pa), noticeability(pb)) + (impossible ? 30 : 0) + (rel === "other" || rel === "cousins" ? 8 : 0) + (fromLegacy ? -4 : 0)),
      recent: isRecent(pa) || isRecent(pb),
    });
  }
  return out;
}

export function aliasClaims(ctx: Context): { claims: Claim[]; unresolved: string[] } {
  const lines = fs.readFileSync(path.join(ROOT, "pipeline/editorial/nicknames.tsv"), "utf8").split("\n").filter((l) => l && !l.startsWith("#"));
  const owners = new Map<string, number[]>();
  ctx.u.players.forEach((p, i) => {
    for (const k of [p.name, ...p.aliases]) owners.set(nameKey(k), [...(owners.get(nameKey(k)) ?? []), i]);
  });
  const claims: Claim[] = [];
  const unresolved: string[] = [];
  for (const line of lines) {
    const [name, nicks] = line.split("|") as [string, string | undefined];
    const hits = ctx.u.players.map((p, i) => ({ p, i })).filter(({ p }) => nameKey(p.name.replace(/ \(\d{4}\)$/, "")) === nameKey(name));
    const hit = hits.sort((x, y) => y.p.stature - x.p.stature)[0];
    if (!hit || !nicks) { unresolved.push(name); continue; }
    const collisions = nicks.split(",").map((n) => n.trim()).filter(Boolean).flatMap((n) => {
      const others = (owners.get(nameKey(n)) ?? []).filter((i) => (ctx.u.players[i] as Player).id !== hit.p.id);
      return others.map((i) => `'${n}' also maps to ${(ctx.u.players[i] as Player).name}`);
    });
    claims.push({
      player: hit.p.name, playerId: hit.p.id, field: "aliases", claimed: nicks,
      shown: "autocomplete search only (type a nickname, get this player); never printed as a fact",
      corroborated: "n-a", evidence: collisions.length > 0 ? `COLLISION: ${collisions.join("; ")}` : "no collisions with other names or aliases",
      checklist: "Confirm each nickname is genuinely used for this player and not a better-known nickname of someone else",
      score: Math.round(18 + noticeability(hit.p) * 0.4 + (collisions.length > 0 ? 45 : 0)), recent: isRecent(hit.p),
    });
  }
  return { claims, unresolved };
}
