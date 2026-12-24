import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import type { AnswerCard } from "@/lib/shared/types";
import { dealSeeded, playsSet, searchList } from "../lib/chain";
import type { Guessed } from "../lib/player";
import type { Notes } from "../lib/spy";
import { APP } from "../lib/stamp";
import type { Exchange } from "../lib/traffic";
import type { Verdicts } from "../lib/verdicts";

/** Everything the checks need to know about one whole game that was played. */
export interface Visit { exchanges: readonly Exchange[]; notes: Notes; guessed: readonly Guessed[]; chain: readonly AnswerCard[]; said: readonly string[]; problems: readonly string[]; base: string; production: boolean }

const FACE = /^\/collage\/faces\/(.+)\.webp$/;
const PICTURE = /\.(png|jpe?g|webp|gif|avif|svg|ico|bmp)$/i;
/** The site's own small pictures for tabs and home screens. */
const SITE = /^\/(favicon|icon|apple-icon|apple-touch-icon|manifest|android-chrome)/;
const TILE = /^\/collage\/stock\/[a-z-]+\.webp$/;

/** Pictures that are part of the code: some script of ours has to draw them, and that script has to be here. */
const built = /^\/_next\/static\/media\/([\w-]+)\.[\w-]+\.(webp|png|avif|svg)$/;
let ours: string[] | null = null;
const collageFiles = (): string[] => (ours ??= readdirSync(path.join(APP, "collage"), { recursive: true, encoding: "utf8" }));
function bakedBy(file: string): string | null {
  const [, name, kind] = built.exec(file) ?? [];
  const source = collageFiles().find((other) => path.basename(other) === `${name}.${kind}`);
  if (!name || !source) return null;
  return collageFiles().filter((other) => /tools\/.+\.(mjs|ts|py)$/.test(other)).find((script) => readFileSync(path.join(APP, "collage", script), "utf8").includes(`${name}.${kind}`)) ?? null;
}

const pathOf = (url: string): string => { try { return decodeURIComponent(new URL(url).pathname); } catch { return url.slice(0, 80); } };
const isPicture = ({ url, type }: Exchange): boolean => !url.startsWith("data:") && (type === "Image" || PICTURE.test(pathOf(url)));

/** When the page was told each name: by the player's own pick, or by the server's answer. */
function namedAt({ exchanges, guessed }: Visit): Map<string, number> {
  const known = new Map<string, number>();
  const learn = (id: string, at: number): void => { known.set(id, Math.min(at, known.get(id) ?? Number.POSITIVE_INFINITY)); };
  for (const { id, at } of guessed) learn(id, at);
  for (const { url, body, answered } of exchanges) {
    if (!/\/api\/(guess|reveal)/.test(url) || !body) continue;
    const answer = (JSON.parse(body) as { answer?: AnswerCard }).answer;
    if (answer) learn(answer.id, answered ?? 0);
  }
  return known;
}

export function checkPictures(visit: Visit, verdicts: Verdicts): void {
  const named = namedAt(visit);
  const pictures = visit.exchanges.filter(isPicture);
  const faces = pictures.flatMap((exchange) => { const id = FACE.exec(pathOf(exchange.url))?.[1]; return id ? [{ id, exchange }] : []; });
  const secret = new Set(visit.chain.map(({ id }) => id));
  const early = faces.filter(({ id, exchange }) => exchange.asked < (named.get(id) ?? Number.POSITIVE_INFINITY) - 1);
  verdicts.add("no photo is asked for before that player was guessed, solved or passed", early.length === 0, early.length === 0 ? `${faces.length} photos of ${new Set(faces.map(({ id }) => id)).size} players, all after their name was known` : `${early.length} photos came too early`,
    early.map(({ id, exchange }) => `${id}${secret.has(id) ? " (A SECRET PLAYER OF THIS CHAIN)" : ""} ${named.has(id) ? `${Math.round((named.get(id) as number) - exchange.asked)} ms too early` : "was never guessed, solved or passed"}`));
  const other = pictures.map(({ url }) => pathOf(url)).filter((file) => !FACE.test(file) && !TILE.test(file) && !SITE.test(file) && !bakedBy(file));
  const scripts = [...new Set(pictures.map(({ url }) => bakedBy(pathOf(url))).filter((script) => script !== null))];
  verdicts.add("the game asks for no other pictures than player photos and print made by our own scripts", other.length === 0, other.length === 0 ? `${pictures.length} picture files, ${pictures.length - faces.length} of them paper and print${scripts.length ? `, drawn by ${scripts.join(", ")}` : ""}` : `${new Set(other).size} other files`, [...new Set(other)]);
}

/** The chain as a list, in any file or reply. Four neighbours in order within a short distance cannot be an accident. */
export async function checkLists(visit: Visit, verdicts: Verdicts): Promise<void> {
  const chains = [visit.chain.map(({ id, name }) => ({ id, name }))];
  if (playsSet()) for (const seed of ["chain-1", "chain-2", "chain-3"]) chains.push((await dealSeeded(visit.base, seed)).answers.map(({ id, name }) => ({ id, name })));
  const escaped = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = chains.flatMap((chain) => [0, 1, 2, 3].map((from) => new RegExp(chain.slice(from, from + 4).map(({ id, name }) => `(?:${escaped(id)}|${escaped(name)})`).join("[^]{0,90}?"), "i")));
  const files = visit.exchanges.filter(({ method, body }) => method === "GET" && body.length > 0);
  const listed = files.filter(({ body }) => patterns.some((pattern) => pattern.test(body))).map(({ url }) => pathOf(url));
  verdicts.add("no file the browser loads lists a chain", listed.length === 0, listed.length === 0 ? `${files.length} files read, ${chains.length} chains looked for` : `${listed.length} files do`, [...new Set(listed)]);
}

/** During a real game: what the server says must never name somebody who is still ahead. */
export function checkReplies(visit: Visit, verdicts: Verdicts): void {
  const late: string[] = [];
  let read = 0;
  let solved = 0;
  for (const { url, body, sent } of [...visit.exchanges].sort((one, two) => one.asked - two.asked)) {
    if (!url.includes("/api/") || !body) continue;
    read += 1;
    let reply: { answer?: AnswerCard } = {};
    try { reply = JSON.parse(body) as { answer?: AnswerCard }; } catch { continue; }
    if (reply.answer && visit.chain[solved]?.id === reply.answer.id) solved += 1;
    const guess = /"guessId":"([^"]+)"/.exec(sent)?.[1];
    for (const { id, name } of visit.chain.slice(solved)) if (id !== guess && (body.includes(id) || body.includes(name))) late.push(`${pathOf(url)} named ${id} after ${solved} rounds`);
  }
  verdicts.add("no reply of the server names a player who is still ahead", late.length === 0, late.length === 0 ? `${read} replies in ${solved} finished rounds` : `${late.length} replies do`, late);
}

export const FORBIDDEN = /\b(wrong|invalid|failed|incorrect)\b|game ?over/i;

/** Letters cut out one at a time are often drawn several times each, once for every layer of paper. */
const squeezed = (text: string): string => text.toLowerCase().replace(/[^a-z]/g, "").replace(/(.)\1+/g, "$1");
const FORBIDDEN_LETTERS = ["wrong", "invalid", "failed", "incorrect", "game over"].map(squeezed);

/** Everything that was drawn within a moment, letter by letter, is read as one word. */
function spelled(lettering: Notes["lettering"]): string[] {
  const words: string[] = [];
  let [word, last] = ["", 0];
  for (const { text, at } of lettering) {
    if (text.length === 1 && at - last < 60) word += text;
    else { if (word.length > 1) words.push(word); word = text.length === 1 ? text : ""; }
    last = at;
  }
  if (word.length > 1) words.push(word);
  return [...new Set(words)];
}

function sources(folder: string): string[] {
  return readdirSync(path.join(APP, folder), { recursive: true, encoding: "utf8" }).filter((name) => /\.(ts|tsx|md)$/.test(name)).map((name) => path.join(APP, folder, name));
}
const flat = (text: string): string => text.toLowerCase().replace(/&apos;|&#39;|\\'|’/g, "'").replace(/&amp;/g, "&").replace(/[\d,.]*\d/g, "#").replace(/\s+/g, " ");

export async function checkWords(visit: Visit, verdicts: Verdicts, read: (file: string) => string): Promise<void> {
  const shown = visit.notes.texts.map(({ text }) => text);
  const lettered = [...new Set(visit.notes.lettering.map(({ text }) => text).filter((text) => text.length > 1))];
  const letters = spelled(visit.notes.lettering);
  const bad = [...shown.filter((text) => FORBIDDEN.test(text)), ...lettered.filter((text) => FORBIDDEN.test(text)).map((text) => `drawn on paper: ${text}`), ...letters.filter((text) => FORBIDDEN_LETTERS.some((word) => squeezed(text).includes(word))).map((text) => `cut out letter by letter: ${text}`)];
  verdicts.add("the words that never appear never appeared", bad.length === 0, bad.length === 0 ? `${shown.length} texts on the page, ${lettered.length} drawn on paper, ${letters.length} cut out letter by letter` : `${bad.length} times`, bad);

  /* What the current game can say: its own code, and what the server answered. */
  const code = ["components", "lib", "engine", "app"].flatMap(sources).filter((file) => !file.includes("/collage/")).map(read).join("\n");
  const constants = [...code.matchAll(/export const ([A-Z_]+) = "([^"]+)"/g)];
  const own = constants.reduce((text, [, name = "", value = ""]) => text.replaceAll(`\${${name}}`, value).replaceAll(`{${name}}`, value), code);
  const replies = visit.exchanges.filter(({ url }) => url.includes("/api/")).map(({ body }) => body).join("\n");
  const said = `${flat(own)}\n${flat(replies)}`;
  const names = searchList().map(({ n }) => n).sort((one, two) => two.length - one.length);
  const surnames = new Set(names.flatMap((name) => name.toLowerCase().split(" ")));
  const strange = [...shown, ...lettered].filter((text) => {
    const plain = names.reduce((left, name) => (left.includes(name) ? left.split(name).join("|") : left), text);
    return flat(plain).split(/[|#·:()/+\-–—",.!?•…→←↑↓×]+/).map((piece) => piece.trim()).filter((piece) => /[a-z]{2}/.test(piece) && !surnames.has(piece)).some((piece) => !said.includes(piece));
  });
  const squeezedSource = squeezed(own);
  strange.push(...letters.filter((text) => !squeezedSource.includes(squeezed(text))).map((text) => `cut out letter by letter: ${text}`));
  verdicts.note("words that are not in the current game's code or in the server's answers (read them, a new sentence here is a broken rule)", `${strange.length}`, [...new Set(strange)].map((text) => text.slice(0, 160)));
}

/** The strict security header of the production build. A development server lets more through, so there this proves nothing. */
export function checkHeader(visit: Visit, verdicts: Verdicts): void {
  const refused = [...visit.notes.violations.map(({ directive, blocked }) => `${directive} stopped ${blocked}`), ...visit.said.filter((line) => /refused to|content security policy/i.test(line))];
  const where = visit.production ? "production build" : "development server, which allows more than the real site: run it with --on preview";
  verdicts.add("the security header stops nothing in a whole game", refused.length === 0, refused.length === 0 ? where : `${refused.length} times`, [...new Set(refused)]);
  verdicts.add("no error on the page, on the console or on the wire in a whole game", visit.problems.length === 0, visit.problems.length === 0 ? where : `${visit.problems.length} different ones`, [...visit.problems]);
}
