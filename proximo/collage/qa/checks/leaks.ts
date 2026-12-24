import type { AnswerCard } from "@/lib/shared/types";
import { heapTraces, WHOLE_TEXTS } from "../lib/heap";
import { Session, type OpenOptions } from "../lib/browser";
import { byName, dealSeeded, inZone, searchList, type Dealt } from "../lib/chain";
import { Player } from "../lib/player";
import { readScript } from "../lib/script";
import { SPY, notesOf } from "../lib/spy";
import { Traffic } from "../lib/traffic";
import type { Verdicts } from "../lib/verdicts";

/**
 * The same page and the same taps twice, with two different secrets. Everybody is in the name list, so finding a name proves nothing. But if the
 * page of chain A knows more about A's secret player than the page of chain B does, then it was told.
 */
const CHANNELS = ["traffic", "page", "storage", "memory", "lookups", "timing", "lettering", "console"] as const;
export type Channel = (typeof CHANNELS)[number];
type Counts = Record<Channel, number>;
export interface Person { id: string; name: string }
interface Look { label: string; counts: Map<string, Counts>; where: Map<string, string[]>; places: Map<string, readonly string[]> }

/** Never an answer. Stands in for one when a leak is planted, so that no real answer is ever put into a page. */
export const DECOY: Person = { id: "victor-wembanyama", name: "Victor Wembanyama" };
export const LEAK = `addEventListener("load", () => setTimeout(() => {
  const id = ${JSON.stringify(DECOY.id)}, name = ${JSON.stringify(DECOY.name)};
  window.__plant = { answer: [id, { next: id + ":" + Date.now() }] };
  localStorage.setItem("proximo:planted", id);
  performance.mark("solve " + id);
  new Image().src = "/collage/faces/" + id + ".webp";
  document.body.dataset.planted = id;
  new Map().get(id);
  document.createElement("canvas").getContext("2d").fillText(name, 0, 0);
  console.debug(id);
}, 400));`;

const wordsOf = ({ id, name }: Person): string[] => { const last = name.split(" ").slice(1).join(" "); return [id, name.toLowerCase(), ...(last.length >= 5 ? [last.toLowerCase()] : [])]; };
const times = (text: string, words: readonly string[]): number => { const low = text.toLowerCase(); return words.reduce((sum, word) => sum + low.split(word).length - 1, 0); };

async function look(session: Session, traffic: Traffic, said: readonly string[], people: readonly Person[], label: string): Promise<Look> {
  const notes = await notesOf(session.page);
  const exchanges = await traffic.settled();
  const heap = await heapTraces(session, new Map(people.map((person) => [person.id, wordsOf(person)])));
  const counts = new Map<string, Counts>();
  const where = new Map<string, string[]>();
  for (const person of people) {
    const words = wordsOf(person);
    const wire = exchanges.filter(({ url, sent, headers, body }) => times(`${url} ${sent} ${headers} ${body}`, words) > 0);
    const memory = heap.get(person.id);
    counts.set(person.id, {
      traffic: exchanges.reduce((sum, { url, sent, headers, body }) => sum + times(url, words) + times(sent, words) + times(headers, words) + times(body, words), 0),
      page: times(notes.dom, words) + notes.texts.reduce((sum, { text }) => sum + times(text, words), 0), storage: times(notes.storage, words), memory: (memory?.strings ?? 0) + (memory?.pointers ?? 0),
      lookups: notes.lookups.find(({ id }) => id === person.id)?.count ?? 0, timing: notes.timings.reduce((sum, name) => sum + times(name, words), 0),
      lettering: notes.lettering.reduce((sum, { text }) => sum + times(text, words), 0), console: said.reduce((sum, line) => sum + times(line, words), 0),
    });
    where.set(person.id, [...wire.map(({ url }) => `wire: ${url.slice(0, 120)}`), ...(memory?.examples.slice(0, 6).map((text) => `memory: ${text}`) ?? [])]);
  }
  return { label, counts, where, places: new Map(notes.lookups.map(({ id, places }) => [id, places])) };
}

interface Visit { dealt: Dealt; looks: Look[]; names: string[]; problems: string[] }

async function visit(options: OpenOptions, seed: string, guesses: readonly string[], secretsAt: (round: number) => Person[], planted: boolean): Promise<Visit> {
  const session = await Session.open({ ...options, before: [SPY, ...(planted ? [LEAK] : [])], flags: [WHOLE_TEXTS] });
  const said: string[] = [];
  session.page.on("console", (message) => said.push(message.text()));
  const traffic = new Traffic(session);
  await traffic.start();
  const player = new Player(session, { seed, pace: 25 });
  await player.deal();
  const looks: Look[] = [];
  try {
    await player.start();
    const [first, second, third, fourth, fifth] = guesses;
    await player.play(readScript(`cover; play random; wait landed; guess ${first}; guess ${second}; guess ${third}; hint; wait landed; wait 1s`));
    looks.push(await look(session, traffic, said, secretsAt(1), "round 1, three guesses and a hint on the table"));
    await player.play(readScript(`pass; next; wait landed; guess ${fourth}; guess ${fifth}; wait landed; wait 1s`));
    looks.push(await look(session, traffic, said, secretsAt(2), "round 2, after a pass and two guesses"));
    return { dealt: player.dealt[0] as Dealt, looks, names: player.guessed.map(({ name }) => name), problems: session.problems };
  } finally { await session.close(); }
}

const personOf = ({ id, name }: AnswerCard): Person => ({ id, name });

export async function checkLeaks(options: OpenOptions, verdicts: Verdicts, planted: boolean, seeds: readonly [string, string] = ["bench-1", "chain-2"]): Promise<void> {
  const base = options.base as string;
  const [one, two] = [await dealSeeded(base, seeds[0]), await dealSeeded(base, seeds[1])];
  const inChains = new Set([...one.answers, ...two.answers].map(({ id }) => id));
  const taken = new Set([...inChains, DECOY.id]);
  const guesses: string[] = [];
  for (const zone of ["far", "deep", "three", "midrange", "deep"] as const) { const pick = inZone(one.answers[0]?.id as string, zone, taken); taken.add(pick.id); guesses.push(pick.name); }
  for (const name of guesses) if (!searchList().some((item) => item.n === name) || !byName(two.answers[0]?.id as string, name)) throw new Error(`${name} cannot be named in both chains`);
  const mine = (dealt: Dealt) => (round: number): Person[] => dealt.answers.slice(round - 1).map(personOf);
  /* Nobody's secret and never guessed: what the page knows about them is what it knows about everybody. */
  const others = [...searchList()].sort((left, right) => right.w - left.w).filter(({ id }) => !taken.has(id)).slice(0, 12).map(({ id, n }) => ({ id, name: n }));
  const all = (round: number): Person[] => [...mine(one)(round), ...mine(two)(round), DECOY, ...others];
  const first = await visit(options, seeds[0], guesses, all, planted);
  const second = await visit(options, seeds[1], guesses, all, false);

  const found = new Map<Channel, string[]>(CHANNELS.map((channel) => [channel, []]));
  const compare = (told: Visit, other: Visit, secrets: (round: number) => Person[]): void => {
    told.looks.forEach((seen, index) => {
      const against = other.looks[index] as Look;
      const more = (id: string, channel: Channel): number => (seen.counts.get(id)?.[channel] ?? 0) - (against.counts.get(id)?.[channel] ?? 0);
      /* One page may hold the whole name list once more than the other. That says nothing about anybody. */
      const usual = Object.fromEntries(CHANNELS.map((channel) => [channel, Math.max(0, ...others.map(({ id }) => more(id, channel)))])) as Counts;
      /* How often a name is looked up depends on how often a list was drawn. Who looks it up does not. */
      const everybody = new Set(others.flatMap(({ id }) => [...(seen.places.get(id) ?? []), ...(against.places.get(id) ?? [])]));
      for (const person of secrets(index + 1)) {
        const extra = (seen.places.get(person.id) ?? []).filter((place) => !everybody.has(place) && !(against.places.get(person.id) ?? []).includes(place));
        if (extra.length > 0) found.get("lookups")?.push(`${seen.label}: ${person.id} was looked up by ${extra.slice(0, 3).join(" | ")}`);
      }
      for (const person of secrets(index + 1)) for (const channel of CHANNELS.filter((name) => name !== "lookups")) {
        const [here, there] = [seen.counts.get(person.id)?.[channel] ?? 0, against.counts.get(person.id)?.[channel] ?? 0];
        if (here > there + usual[channel]) found.get(channel)?.push(`${seen.label}: ${person.id} ${here} times instead of ${there}. ${(seen.where.get(person.id) ?? []).filter((line) => !(against.where.get(person.id) ?? []).includes(line)).slice(0, 4).join(" | ")}`);
      }
    });
  };
  compare(first, second, (round) => [...mine(one)(round), ...(planted ? [DECOY] : [])]);
  compare(second, first, mine(two));

  const WHAT: Record<Channel, string> = {
    traffic: "nothing sent or received names a player who is still secret", page: "nothing in the page's text, labels or markup names a secret player", storage: "nothing kept by the browser (storage, cookies, address, history) names a secret player",
    memory: "nothing in the page's memory knows a secret player better than any other name", lookups: "the page never looks a secret player up in its own tables (looks, faces, costumes, name list)", timing: "no timer, mark or file name names a secret player",
    lettering: "nothing drawn onto paper names a secret player", console: "nothing on the console names a secret player",
  };
  const compared = first.looks.reduce((sum, _, index) => sum + mine(one)(index + 1).length + mine(two)(index + 1).length, 0);
  for (const channel of CHANNELS) { const lines = found.get(channel) ?? []; verdicts.add(WHAT[channel], lines.length === 0, lines.length === 0 ? `${compared} comparisons against ${others.length} players nobody asked about, two chains with the same ${guesses.length} guesses` : `${lines.length} times`, lines); }
}
