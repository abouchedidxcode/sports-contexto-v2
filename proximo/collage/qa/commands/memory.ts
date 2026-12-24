import { NETWORKS, Session } from "../lib/browser";
import { holders, type Holder } from "../lib/blame";
import { lineChart } from "../lib/chart";
import { NO_SAFARI, safariPath } from "../lib/engines";
import { megabytes, processesOf, Scales, type Reading } from "../lib/footprint";
import { GRAPHICS, graphicsOf, type Graphics } from "../lib/graphics";
import type { Options } from "../lib/options";
import { ownersOf, ownerLine, type Owner } from "../lib/owners";
import { Player } from "../lib/player";
import { reactionLine } from "../lib/reaction";
import { readScript } from "../lib/script";
import { Run } from "../lib/stamp";
import { momentsOf } from "../lib/timeline";
import { joined } from "../lib/witness";

/** BAR.md, "Runs everywhere". In megabytes. */
const BAR = { page: 450, card: 160, growth: 30, cardGrowth: 12 } as const;
/** How much the bench puts into the page at the end, to prove that it is looking at the right process. */
const PROOF_MB = 96;

const ROUND = "guess far; guess deep; fast three, midrange; wait landed; hint; guess paint; wait 1.5s; guess rim; solve; wait 1s; next";
const ONE_CHAIN = `play random; repeat 7 { ${ROUND} }; wait still; wait 2s`;

interface Weighed { at: number; graphics: Graphics }
export interface RoundWeight { name: string; from: number; pageFloor: number; pagePeak: number; cardProcess: number; card: number; textures: number; buffers: number; sheets: number; bitmaps: number }

const least = (values: readonly number[]): number => (values.length ? Math.min(...values) : 0);
const most = (values: readonly number[]): number => (values.length ? Math.max(...values) : 0);

function weigh(rounds: readonly { name: string; at: number }[], to: number, readings: readonly Reading[], weighed: readonly Weighed[]): RoundWeight[] {
  return rounds.map(({ name, at }, index) => {
    const end = rounds[index + 1]?.at ?? to;
    const inside = readings.filter((reading) => reading.at >= at && reading.at < end);
    const last = [...weighed].reverse().find((item) => item.at < end && item.at >= at)?.graphics;
    return {
      name, from: at, pageFloor: megabytes(least(inside.map(({ page }) => page))), pagePeak: megabytes(most(inside.map(({ page }) => page))), cardProcess: megabytes(most(inside.map(({ card }) => card))),
      card: megabytes(last ? last.total : 0), textures: megabytes(last ? last.textures : 0), buffers: megabytes(last ? last.buffers + last.renderbuffers : 0), sheets: megabytes(last ? last.sheets.bytes : 0), bitmaps: megabytes(last ? last.bitmaps.bytes : 0),
    };
  });
}

/** Megabytes a round that a line through the rounds climbs by. */
export function climb(values: readonly number[]): number {
  const count = values.length;
  if (count < 3) return 0;
  const centre = (count - 1) / 2;
  const mean = values.reduce((sum, value) => sum + value, 0) / count;
  const above = values.reduce((sum, value, index) => sum + (index - centre) * (value - mean), 0);
  const below = values.reduce((sum, _, index) => sum + (index - centre) ** 2, 0);
  return above / below;
}

/** Leaks a little every round, on purpose, to prove that the check sees it. */
const LEAK = "window.__leak = []; setInterval(() => { const round = window.__collage?.round() ?? 0; if (round > window.__leak.length) window.__leak.push(new Uint8Array(24 * 1048576).fill(round)); }, 500);";

/**
 * `memory [--engine safari] [--on preview]`: a whole seven-round game, the memory of the page's own process and of everything on the graphics card
 * once a second, drawn round by round. `soak --minutes 20` plays chain after chain the same way.
 */
async function weighGame(options: Options, minutes: number): Promise<number> {
  const engine = options.maybe("engine") ?? "safari";
  if (engine === "safari" && !safariPath()) { process.stdout.write(`${NO_SAFARI}\n`); return 0; }
  const browser = { ...options.browserFor(engine === "safari" ? "safari" : "chrome"), base: options.baseOr("preview") };
  const run = new Run(`${minutes > 0 ? "soak" : "memory"}-${browser.device.name}-${engine}${options.has("plant") ? "-planted" : ""}`, browser.base);
  if (options.has("with")) run.say(`WITH AN EXTRA SCRIPT in the page: ${options.text("with", "")}`);
  if (options.has("change")) run.say(`WITH THE GAME'S SCRIPTS CHANGED on the way to this browser: ${options.text("change", "")}`);
  const session = await Session.open({ ...browser, before: [GRAPHICS, ...(browser.before ?? []), ...(options.has("plant") ? [LEAK] : [])] });
  const player = new Player(session, { seed: options.text("seed", "bench-1") });
  const chain = readScript(ONE_CHAIN);
  await player.deal(chain);
  const from = Date.now();
  const weighed: Weighed[] = [];
  let scales: Scales | null = null;
  let playing = true;
  let stopped: string | null = null;
  let proof = 0;
  let over = 0;
  let kept: Holder[] = [];
  let fullest = 0;
  let owners: Owner[] = [];
  const look = async (): Promise<void> => {
    while (playing) {
      const graphics = await graphicsOf(session.page);
      if (graphics) weighed.push({ at: Date.now(), graphics });
      if (graphics && graphics.total > fullest * 1.03) { fullest = graphics.total; owners = await ownersOf(session.page); }
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
  };
  let looking: Promise<void> = Promise.resolve();
  let chains = 0;
  try {
    await player.start();
    scales = new Scales(processesOf(session.isSafari ? "safari" : "chrome"));
    looking = look();
    await player.play(readScript("cover; wait 2s"));
    do { await player.play(chains === 0 ? chain : readScript(`home; wait 1s; ${ONE_CHAIN}`)); chains += 1; } while (Date.now() - from < minutes * 60_000);
    over = Date.now();
    kept = await holders(session);
    const before = scales.last?.page ?? 0;
    await session.page.evaluate((size) => { (window as unknown as Record<string, unknown>)["__proof"] = new Uint8Array(size).fill(7); }, PROOF_MB * 1_048_576);
    await session.page.waitForTimeout(1200);
    proof = megabytes((scales.last?.page ?? 0) - before);
  } catch (problem) { stopped = problem instanceof Error ? problem.message : String(problem); }
  playing = false;
  await looking;
  const to = Date.now();
  const missed = (browser.changes?.length ?? 0) - session.changed.size;
  if (missed > 0) run.say(`${missed} of the changes were found nowhere in the game's scripts, so they changed nothing`);
  await player.collect();
  const sight = joined(player.sightings);
  const readings = scales?.readings ?? [];
  scales?.stop();
  await session.close();

  const moments = momentsOf(sight, player.marks);
  const starts = moments.filter(({ name }) => /^r\d+\.(open|turn)$|^final\.shown$/.test(name)).map(({ name, at }) => ({ name: name.replace(/^final.*/, "end").replace(/\..*/, ""), at }));
  const endOfGame = over || to;
  const rounds = weigh([{ name: "cover", at: from }, ...starts], endOfGame, readings, weighed);
  const played = rounds.filter(({ name }) => /^r\d/.test(name));
  const peak = { page: most(rounds.map(({ pagePeak }) => pagePeak)), card: megabytes(most(weighed.map(({ graphics }) => graphics.peak))), cardProcess: most(rounds.map(({ cardProcess }) => cardProcess)) };
  const settled = played.slice(1);
  const growth = { page: Number(((settled[settled.length - 1]?.pageFloor ?? 0) - (settled[0]?.pageFloor ?? 0)).toFixed(1)), card: Number(((settled[settled.length - 1]?.card ?? 0) - (settled[0]?.card ?? 0)).toFixed(1)) };
  const perRound = { page: Number(climb(settled.map(({ pageFloor }) => pageFloor)).toFixed(1)), card: Number(climb(settled.map(({ card }) => card)).toFixed(1)) };
  const lastWeight = weighed[weighed.length - 1]?.graphics;
  const samples = lastWeight?.samples ?? { screen: 0, targets: 0 };
  const phone = browser.device.touch && browser.device.scale >= 2;
  const rows: [string, boolean, string][] = [
    ["the page's process stays under 450 MB", peak.page < BAR.page && peak.page > 0, `${peak.page} MB at most`],
    ["textures and buffers on the graphics card stay under 160 MB", peak.card < BAR.card && peak.card > 0, `${peak.card} MB at most, by adding up every call that puts something there`],
    ["the page does not grow from round to round", growth.page < BAR.growth && perRound.page < BAR.growth / 5, `${growth.page} MB between the quietest moments of round 2 and of the last round, ${perRound.page} MB a round`],
    ["the graphics card does not fill up from round to round", growth.card < BAR.cardGrowth, `${growth.card} MB from round 2 to the last round, ${perRound.card} MB a round`],
    ...(phone ? [["no multisampling on a phone with a pixel ratio of 2 or more", samples.screen === 0 && samples.targets === 0, `${samples.screen} samples on screen, ${samples.targets} off screen`] as [string, boolean, string]] : []),
    [`these are the page's own processes: ${PROOF_MB} MB put into the page at the end are seen`, Math.abs(proof - PROOF_MB) < 24, `${proof} MB more`],
  ];
  const seconds = (at: number): number => (at - from) / 1000;
  const shown = readings.filter(({ at }) => at < endOfGame);
  const short = endOfGame - from < 300_000;
  await lineChart(run.file("memory.png"), {
    title: `Memory through ${chains || "part of"} ${chains === 1 ? "whole game" : "whole games"} · ${browser.device.name}, ${engine === "safari" ? "Safari's engine" : "Chrome"}`, foot: run.caption, marks: chains > 1 ? rounds.filter(({ name }) => name === "r1").map(({ from: at }, index) => ({ at: seconds(at), label: `game ${index + 1}` })) : rounds.map(({ name, from: at }) => ({ at: seconds(at), label: name })),
    ...(short ? { xName: "seconds", perX: 1 } : {}),
    panels: [
      { title: "Processes, as the system counts them", unit: "MB", limit: { name: "bar for the page", value: BAR.page }, series: [{ name: "page", points: shown.map(({ at, page }) => [seconds(at), page / 1_048_576]) }, { name: "graphics", points: shown.map(({ at, card }) => [seconds(at), card / 1_048_576]) }] },
      { title: "On the graphics card, by adding up the game's own calls", unit: "MB", limit: { name: "bar", value: BAR.card }, series: [{ name: "everything", points: weighed.map(({ at, graphics }) => [seconds(at), graphics.total / 1_048_576]) }, { name: "textures", points: weighed.map(({ at, graphics }) => [seconds(at), graphics.textures / 1_048_576]) }, { name: "2D sheets", points: weighed.map(({ at, graphics }) => [seconds(at), graphics.sheets.bytes / 1_048_576]) }] },
    ],
  });
  run.json("memory.json", { owners, kept, peak, growth, perRound, rounds, biggest: lastWeight?.biggest ?? [], counts: lastWeight?.counts ?? null, networks: Object.keys(NETWORKS), readings: shown, weighed: weighed.map(({ at, graphics: { uploads, ...rest } }) => ({ at, ...rest, uploads: uploads.length })) });
  const table = ["| | page, quietest | page, most | graphics process | on the card | textures | buffers and targets | 2D sheets | open bitmaps |", "|---|---|---|---|---|---|---|---|---|", ...rounds.map((round) => `| ${round.name} | ${round.pageFloor} | ${round.pagePeak} | ${round.cardProcess} | ${round.card} | ${round.textures} | ${round.buffers} | ${round.sheets} | ${round.bitmaps} |`)];
  const verdicts = rows.map(([what, passed, detail]) => `${passed ? "pass" : "NOT YET"} ${what}: ${detail}`);
  for (const line of verdicts) run.say(line);
  run.say(`who held the graphics card at its fullest, ${megabytes(fullest)} MB, the canvas itself left out:`);
  for (const owner of owners.slice(0, 10)) run.say(`  ${ownerLine(owner)}`);
  run.say("2D sheets still held after the last round, by who made them:");
  for (const { who, count, bytes } of kept.slice(0, 10)) run.say(`  ${megabytes(bytes)} MB in ${count}: ${who}`);
  run.say(reactionLine(sight));
  if (stopped) run.say(`STOPPED EARLY at ${stopped}`);
  for (const problem of session.problems) run.say(`TROUBLE ${problem}`);
  run.text("report.md", [`# Memory, ${chains} ${chains === 1 ? "game" : "games"}`, "", run.caption, "", ...verdicts.map((line) => `- ${line}`), "", ...table, "", "Who held the graphics card at its fullest, the canvas itself left out:", "", ...owners.slice(0, 24).map((owner) => `- ${ownerLine(owner)}`), "", "2D sheets still held after the last round, by who made them (names need the development server):", "", ...kept.slice(0, 20).map(({ who, count, bytes }) => `- ${megabytes(bytes)} MB in ${count}: ${who}`), "", "All in MB. `page` is the process that runs the game, as macOS and iOS count it when they decide which tab to close. A Mac is not a phone: the engine is the one iPhones run, but the phone's own picture memory and its limits are not here.", "",
    browser.base.endsWith("3310") ? "NOTE: this was the development server. Its code is several times bigger than the real build's." : "", ""].join("\n"));
  run.say(`open ${run.file("memory.png")}`);
  return !stopped && rows.every(([, passed]) => passed) && session.problems.length === 0 ? 0 : 1;
}

export const memory = (options: Options): Promise<number> => weighGame(options, 0);
export const soak = (options: Options): Promise<number> => weighGame(options, options.number("minutes", 20));
