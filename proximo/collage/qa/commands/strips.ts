import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { cutOut, slowed } from "../lib/film";
import type { Options } from "../lib/options";
import { CAPTURES, latestRun } from "../lib/stamp";
import { sheet, strip, type FilmNote } from "../lib/strip";

/** A film by its run folder, a part of the folder's name, or nothing for the newest. */
function filmFrom(word: string | undefined): { note: FilmNote; folder: string } {
  const folder = word && existsSync(word) ? path.resolve(word) : latestRun(word ?? "-record-");
  if (!folder) throw new Error(`No recording${word ? ` with "${word}" in its name` : ""} in ${CAPTURES}`);
  const name = readdirSync(folder).find((file) => file.endsWith(".json") && existsSync(path.join(folder, file.replace(/\.json$/, ".mp4"))));
  if (!name) throw new Error(`${folder} has no film with notes`);
  return { note: JSON.parse(readFileSync(path.join(folder, name), "utf8")) as FilmNote, folder };
}

/** Seconds, or the name of a moment, with an offset if wanted: `12.4`, `r1.guess2.landed`, `r1.guess2.landed-0.3`. */
function timeOf(note: FilmNote, text: string): number {
  if (/^\d+(\.\d+)?$/.test(text)) return Number(text);
  const [, name = text, offset = "0"] = /^(.*?)([+-]\d+(?:\.\d+)?)?$/.exec(text) ?? [];
  const moment = note.moments.find((other) => other.name === name) ?? note.moments.find((other) => other.name.includes(name));
  if (!moment) throw new Error(`No moment "${name}". There are: ${note.moments.map((other) => other.name).join(", ")}`);
  return moment.seconds + Number(offset);
}

/** `strip [run] --at r1.guess2.landed-0.3 --seconds 1.2 [--every 1] [--crop w:h:x:y] [--clip]`: every picture of a moment of a film that is already there. */
export async function stripOf(options: Options): Promise<number> {
  const { note, folder } = filmFrom(options.words[0]);
  const at = options.text("at", "guess1.landed-0.4");
  const start = Math.max(0, timeOf(note, at));
  const seconds = options.number("seconds", 1.2);
  const name = `strip-${at.replace(/[^a-z0-9.+-]+/gi, "-")}`;
  const out = path.join(folder, `${name}.png`);
  await strip(note, out, { start, seconds, every: options.number("every", 1), columns: options.number("columns", 12), cellWidth: options.number("cell", note.device.width > note.device.height ? 320 : 180), crop: options.maybe("crop") ?? null, title: `${at}, ${seconds} s` });
  process.stdout.write(`${out}\n`);
  if (options.has("clip")) {
    await cutOut(note.film, path.join(folder, `${name}.mp4`), start, seconds);
    await slowed(note.film, path.join(folder, `${name}-quarter-speed.mp4`), start, seconds, true).catch(() => slowed(note.film, path.join(folder, `${name}-quarter-speed.mp4`), start, seconds, false));
    process.stdout.write(`${path.join(folder, `${name}.mp4`)} and the same at quarter speed\n`);
  }
  return 0;
}

/** `sheet [run] [--moments landed,card] [--every 5]`: one picture for each moment, or one every so many seconds. */
export async function sheetOf(options: Options): Promise<number> {
  const { note, folder } = filmFrom(options.words[0]);
  const wanted = options.maybe("moments")?.split(",");
  const every = options.number("every", 0);
  const moments = every > 0 ? Array.from({ length: Math.ceil(note.seconds / every) }, (_, index) => ({ name: "", seconds: index * every })) : note.moments.filter((moment) => (wanted ? wanted.some((part) => moment.name.includes(part)) : !/beat|press|picked/.test(moment.name)));
  const out = path.join(folder, `sheet-${every > 0 ? `every-${every}s` : wanted?.join("-") ?? "all"}.png`);
  const wide = note.device.width > note.device.height;
  await sheet(note, out, moments, path.basename(folder), options.number("cell", wide ? 520 : 260), options.number("columns", wide ? 4 : 9));
  process.stdout.write(`${out}\n`);
  return 0;
}
