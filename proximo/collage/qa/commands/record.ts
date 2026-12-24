import path from "node:path";
import { cutOut, slowed } from "../lib/film";
import { scenarioFrom, type Options } from "../lib/options";
import { reactionLine } from "../lib/reaction";
import { onsets, spliced } from "../lib/sound";
import { Run } from "../lib/stamp";
import { packed, sheet, strip, type FilmNote } from "../lib/strip";
import { dropPictures, film, type Filmed } from "../lib/take";
import { momentNamed, paceOf, type Moment } from "../lib/timeline";

/** The moments critics look at closely, and how much to show before and after. */
export const CLOSE_UPS = [
  { name: "slap", what: "first guess, from the pick until it has settled", from: "r*.guess1.picked", to: "r*.guess1.landed", before: 0.15, after: 0.9 },
  { name: "slap-close", what: "a close guess", from: "r1.guess6.picked", to: "r1.guess6.landed", before: 0.15, after: 0.9 },
  { name: "solve", what: "the last guess to the player card", from: "r1.reveal", to: "r1.card", before: 0.9, after: 0.4 },
  { name: "turn", what: "page turn until the next court is ready", from: "r2.turn", to: "r2.ready", before: 0.2, after: 0.6 },
  { name: "open", what: "cover to court", from: "r1.open", to: "r1.ready", before: 0.3, after: 0.5 },
] as const;

export const noteOf = (take: Filmed): FilmNote => ({
  film: take.film, from: take.from, seconds: take.made.seconds, moments: take.moments.map((moment) => ({ name: moment.name, seconds: Number(((moment.at - take.from) / 1000).toFixed(4)) })),
  fresh: packed(take.made.slots), device: { width: take.player.session.device.width, height: take.player.session.device.height, scale: take.player.session.device.scale }, caption: take.run.caption,
});

/** In words, what the film is and is not. */
export function aboutFilm(take: Filmed): string[] {
  const { made, pace, sync, recorder, run } = take;
  const moving = take.sight.frames.length;
  const biggest = [...pace.late].sort((one, two) => two.ms - one.ms).slice(0, 5);
  const slow = [...take.sight.slow].sort((one, two) => two.took - one.took).slice(0, 5);
  return [
    `${made.seconds.toFixed(1)} s at real speed, 60 pictures a second in the file. The page was never slowed or stepped for the camera.`,
    `The page ran at ${pace.fps} frames a second on average (${moving} frames), worst gap ${pace.worstMs} ms, ${pace.over34} gaps over 34 ms, ${pace.over50} over 50 ms.`,
    `The browser drew ${recorder.frames.length} pictures, ${made.fresh} of ${made.slots.length} sixtieths of the film show a new one (a sheet at rest is not drawn again), ${made.dropped} did not fit in.`,
    ...biggest.map((gap) => `Late by ${gap.ms} ms at ${((gap.at - take.from) / 1000).toFixed(2)} s.`),
    ...slow.map((frame) => `Long frame of ${Math.round(frame.took)} ms at ${((frame.at - take.from) / 1000).toFixed(2)} s: ${frame.blame.join("; ") || "no script to blame"}.`),
    made.hasSound
      ? take.proof && sync ? `Sound is the game's own mix, ${take.proof.inSync ? "in sync within one frame" : "OUT OF SYNC"}: flash and click at the end of the take are ${take.proof.pairs.map((pair) => pair.apartMs).join(", ")} ms apart in the finished film (moved by ${sync.shiftMs} ms).` : "Sound is the game's own mix, but the end slate could not be read, so its timing is not proven."
      : "NO SOUND: the game gave no sound stream (window.__collage.sound() is null).",
    `${reactionLine(take.sight)}.`,
    `Machine load ${run.stamp.machine.load} on ${run.stamp.machine.cores} cores when it started.`,
  ];
}

export async function finishFilm(take: Filmed, name: string, keep: boolean): Promise<FilmNote> {
  const { run } = take;
  const note = noteOf(take);
  run.json(`${name}.json`, note);
  run.json("moments.json", take.moments.map((moment) => ({ ...moment, seconds: Number(((moment.at - take.from) / 1000).toFixed(3)) })));
  run.json("guesses.json", take.player.guessed);
  const { slow, inputs, answered } = take.sight;
  run.json("page.json", { pace: take.pace, slow, inputs, answered });
  if (!keep) dropPictures(take);
  return note;
}

const within = (moments: readonly Moment[], from: string, to: string): { from: Moment; to: Moment } | null => {
  const start = momentNamed(moments, from);
  if (!start) return null;
  const round = start.name.split(".")[0] as string;
  const end = moments.find((moment) => moment.at >= start.at && moment.name === to.replace(/^r[*\d]+/, round));
  return end ? { from: start, to: end } : null;
};

export async function record(options: Options): Promise<number> {
  const word = options.words[0] ?? "tour";
  const scenario = scenarioFrom(word, options);
  const device = options.text("device", "phone");
  const run = new Run(`record-${scenario.name}-${device}`, options.base);
  const take = await film(run, scenario, options.browser, scenario.name);
  const { player, problems, stopped } = take;
  const note = await finishFilm(take, scenario.name, options.has("keep"));
  run.say(`film ${take.film}`);
  for (const line of aboutFilm(take)) run.say(`  ${line}`);

  const done: string[] = [];
  if (!options.has("fast")) {
    for (const close of CLOSE_UPS) {
      const piece = within(take.moments, close.from, close.to);
      if (!piece) continue;
      const start = Math.max(0, (piece.from.at - take.from) / 1000 - close.before);
      const seconds = Math.min(take.made.seconds - start, (piece.to.at - piece.from.at) / 1000 + close.before + close.after);
      await cutOut(take.film, run.file(`${close.name}.mp4`), start, seconds);
      await slowed(take.film, run.file(`${close.name}-quarter-speed.mp4`), start, seconds, take.made.hasSound);
      await strip(note, run.file(`${close.name}-strip.png`), { start, seconds: Math.min(seconds, 3), every: seconds > 1.6 ? 2 : 1, title: `${close.name}: ${close.what}`, cellWidth: device === "desktop" ? 320 : 180 });
      const pace = paceOf(take.sight.frames, piece.from.at, piece.to.at);
      done.push(`${close.name}: ${((piece.to.at - piece.from.at) / 1000).toFixed(2)} s, ${pace.fps} frames a second, worst gap ${pace.worstMs} ms`);
    }
    const shots = take.moments.filter((moment) => moment.name.startsWith("shot.") || /\.(ready|landed|named|card|hint\d+)$/.test(moment.name));
    const chosen = shots.filter((_, index) => shots.length <= 36 || index % Math.ceil(shots.length / 36) === 0);
    await sheet(note, run.file("sheet.png"), chosen.map((moment) => ({ name: moment.name.replace("shot.", ""), seconds: (moment.at - take.from) / 1000 + (moment.name.startsWith("shot.") ? 0 : 0.25) })), `${scenario.name} on ${device}`, device === "desktop" ? 520 : 260, device === "desktop" ? 4 : 9);
  }
  for (const line of done) run.say(`  ${line}`);
  for (const line of player.skipped) run.say(`SKIPPED ${line}`);
  if (stopped) run.say(`STOPPED EARLY at ${stopped}`);
  for (const problem of problems) run.say(`TROUBLE ${problem}`);
  if (run.moved) run.say("NOTE: somebody saved a game file while this was filmed. The page was shielded from it, but parts that load late may be newer than the rest.");
  const sound = spliced(take.recorder.tapes, take.from, take.made.seconds, take.sync?.shiftMs ?? 0);
  if (sound) run.say(`  ${onsets(sound).length} separate sounds heard`);
  run.text("report.md", [`# ${scenario.name} on ${device}`, "", run.caption, "", `Chain ${scenario.seed}. Page ${player.session.url}`, "", ...aboutFilm(take).map((line) => `- ${line}`), ...done.map((line) => `- ${line}`), "",
    ...(stopped ? [`**Stopped early** at ${stopped}`, ""] : []), ...(problems.length ? ["## Trouble on the page", "", ...problems.map((line) => `- ${line}`), ""] : ["No errors on the page.", ""]),
    "Files: the whole take, close-ups at real and at quarter speed (the same pictures held four times as long, nothing added), strips of every picture, `sheet.png` with one picture a moment.", ""].join("\n"));
  run.say(`open ${path.relative(process.cwd(), run.folder)}`);
  return stopped || problems.length > 0 ? 1 : 0;
}
