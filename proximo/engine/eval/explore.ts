import { loadUniverse } from "../load";
import { rankAll } from "../ranking";

const u = loadUniverse();
const targets = (process.argv[2] ?? "LeBron James,Stephen Curry,Michael Jordan,Tim Duncan,Dirk Nowitzki,Draymond Green,Larry Bird,Nikola Jokic").split(",");
const probes = ["Kobe Bryant", "Shaquille O'Neal", "Kevin Durant", "Magic Johnson", "Giannis Antetokounmpo", "Klay Thompson", "Jason Kidd", "Kevin Garnett"];
const byName = (n: string): number => { try { return u.findByName(n); } catch { return -1; } };
for (const t of targets) {
  const ti = byName(t);
  if (ti < 0) { console.log(`?? ${t}`); continue; }
  const r = rankAll(u, ti);
  console.log(`\n=== ${t} (${u.guessable.length} guessable) ===`);
  console.log(r.order.slice(1, 26).map((i, k) => `${k + 2}.${(u.players[i] as { name: string }).name}`).join("  "));
  console.log("probes:", probes.map((n) => `${n}=${r.rankOf.get(byName(n)) ?? "-"}`).join("  "));
}
