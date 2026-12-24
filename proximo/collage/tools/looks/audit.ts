import { gzipSync } from "node:zlib";
import { readLooks, sources, styles } from "../../looks";
import { build, profile, roster } from "./table";
import { leftShots, middle, readFacts, selected } from "./wikidata";

const players = roster();
const facts = readFacts(players, process.argv[2] ?? "../../art-src/looks/facts.json");
const measurements = selected(facts);
const output = build(players, measurements, leftShots(players));
const table = readLooks(JSON.parse(output));
const looks = players.map(p => ({ ...table.of({ ...p, team: "" }), name: p.name }));
const line = (text = ""): void => { process.stdout.write(text + "\n"); };
const fmt = (x: number): string => x.toFixed(2);
const heightErrors: number[] = [];
const weightErrors: number[] = [];
const checks: string[] = [];

function difference(reference: number | undefined, values: number[], errors: number[]): number {
  const value = middle(values);
  if (!reference || !value) return 0;
  errors.push(Math.abs(reference - value));
  return Math.max(...values.map(x => Math.abs(reference - x)));
}

function summary(errors: number[]): string {
  errors.sort((a, b) => a - b);
  const n = errors.length;
  const median = (errors[Math.floor((n - 1) / 2)]! + errors[Math.floor(n / 2)]!) / 2;
  return [n, fmt(median), fmt(errors[n - 1]!)].join(" | ");
}

for (const p of players) {
  const record = facts.get(p.id);
  if (!record) continue;
  const { item, heights, weights } = record;
  const checked = profile(p);
  const dh = difference(checked?.height, heights, heightErrors);
  const dw = difference(checked?.weight, weights, weightErrors);
  const reasons: string[] = [];
  if (dh > 5) reasons.push("Δh " + fmt(dh));
  if (dw > 12) reasons.push("Δw " + fmt(dw));
  if (heights.some(h => h < 160 || h > 235)) reasons.push("height");
  if (weights.some(w => w < 60 || w > 160)) reasons.push("mass");
  const ratios = heights.flatMap(h => weights.map(w => w / (h / 100) ** 2));
  if (ratios.some(r => r < 18.5 || r > 31)) reasons.push("build");
  if ((heights.at(-1) ?? 0) - (heights[0] ?? 0) > 5) reasons.push("height spread");
  if ((weights.at(-1) ?? 0) - (weights[0] ?? 0) > 12) reasons.push("mass spread");
  if (!reasons.length) continue;
  const link = '[' + p.name + '](https://www.wikidata.org/wiki/' + item + ')';
  const audit = '[NBA](https://www.nba.com/stats/player/' + p.nbaId + '/career)';
  const look = table.of({ ...p, team: "" });
  const sizes = heights.map(fmt).join(", ") + " / " + (weights.map(fmt).join(", ") || "—");
  checks.push([link, sizes, reasons.join(", "), fmt(look.height) + " / " + fmt(look.weight), look.source, audit].join(" | "));
}

line("## Build counts");
line();
line(looks.length + " players, " + gzipSync(output).length + " bytes gzipped. " +
  looks.filter(p => p.hand === "L").length + " left shots.");
line();
for (const source of sources) line("- " + source + " " + looks.filter(p => p.source === source).length);
line("- Both dimensions estimated " + looks.filter(p => p.source === "typical" && !measurements.get(p.id)?.height).length);
line();
line("## Absolute differences against profiles");
line();
line("Measure | Pairs | Median | Maximum");
line("--- | ---: | ---: | ---:");
line("Height in cm | " + summary(heightErrors));
line("Weight in kg | " + summary(weightErrors));
line();
line("## Review of all raw candidates");
line();
line("Each row links to its Wikidata item and an independent NBA check. Measurements are cm / kg. " +
  "Δh and Δw give the largest absolute difference across **all** best-rank statements, including alternatives. " +
  "Spread compares those alternatives with one another. Build flags mass divided by squared height in metres below 18.5 or above 31.");
line();
line("Player | Wikidata | Flag | Used | Source | Check");
line("--- | --- | --- | --- | --- | ---");
checks.forEach(row => line(row));
line();
line("## Extremes");
line();
line("Sorted on unrounded values, breaking ties by player id. Each entry shows cm / kg.");
line();
line("Shortest | Tallest | Lightest | Heaviest");
line("--- | --- | --- | ---");
const columns = (["height", "weight"] as const).flatMap(key => [1, -1].map(direction =>
  [...looks].sort((a, b) => direction * (a[key] - b[key])).slice(0, 10)));
for (let i = 0; i < 10; i++) {
  line(columns.map(column => {
    const p = column[i]!;
    return p.name + " " + fmt(p.height) + " / " + fmt(p.weight) + " (" + p.source + ")";
  }).join(" | "));
}

const sample = [
  "muggsy-bogues", "allen-iverson", "michael-jordan", "kevin-durant", "shaquille-o-neal", "yao-ming", "manute-bol",
  "victor-wembanyama", "stephen-curry", "klay-thompson", "larry-bird", "magic-johnson", "kobe-bryant", "lebron-james",
  "bill-russell", "wilt-chamberlain", "kareem-abdul-jabbar", "hakeem-olajuwon", "david-robinson", "patrick-ewing",
  "tim-duncan", "dirk-nowitzki", "kevin-garnett", "charles-barkley", "karl-malone", "john-stockton", "steve-nash",
  "chris-paul", "jason-kidd", "isiah-thomas", "oscar-robertson", "jerry-west", "julius-erving", "dominique-wilkins",
  "vince-carter", "scottie-pippen", "dennis-rodman", "ben-wallace", "draymond-green", "ray-allen", "reggie-miller",
  "dwyane-wade", "manu-ginobili", "james-harden", "russell-westbrook", "kyrie-irving", "damian-lillard", "ja-morant",
  "giannis-antetokounmpo", "nikola-jokic", "luka-doncic", "joel-embiid", "anthony-davis", "kawhi-leonard",
  "jayson-tatum", "anthony-edwards", "shai-gilgeous-alexander", "zion-williamson", "jalen-brunson", "devin-booker",
];
line();
line("## Style review");
line();
line(styles.map(s => s + " " + looks.filter(p => p.style === s).length).join(", ") + ".");
line();
line("Player | Style | Player | Style | Player | Style");
line("--- | --- | --- | --- | --- | ---");
for (let i = 0; i < sample.length; i += 3) {
  line(sample.slice(i, i + 3).map(id => {
    const p = looks.find(p => p.id === id);
    if (!p) throw new Error(id);
    return p.name + " | " + p.style;
  }).join(" | "));
}
