import { loadUniverse } from "../load";
import { score, total } from "../similarity";
const u = loadUniverse();
const [a, ...bs] = process.argv.slice(2) as [string, ...string[]];
const f = (n: string): number => u.findByName(n);
for (const b of bs) {
  const c = score(u, f(a), f(b));
  const e = u.teammates[f(a)]?.get(f(b));
  console.log(b, total(c).toFixed(1), JSON.stringify(Object.fromEntries(Object.entries(c).filter(([, v]) => v > 0).map(([k, v]) => [k, +v.toFixed(1)]))), e ? JSON.stringify(e) : "");
}
