import type { Zone } from "@/engine/ranking";

/**
 * The little language takes are written in. One step a line, or several on a line with `;` between them. `//` starts a comment.
 *
 *   cover | cover first                 wait for the cover. `first` is a first visit, with the how-to slides open
 *   slides | slides skip                read the how-to slides to the end (starts today's chain) or skip them
 *   play random | play daily | resume   leave the cover
 *   guess Tim Duncan                    type a name, pick it, wait until it has landed
 *   guess #510 | guess rim              whoever lands on that rank, or somebody known from that zone: rim paint midrange three deep far
 *   guess answer                        the mystery player, without waiting for the show (`solve` waits for the card)
 *   fast far, deep, #38 | fast 6        names one after the other without waiting for any of them
 *   miss Zzyzx                          a name that is not in the list, sent with Enter
 *   typing Kob | clear                  letters left standing in the box | empty the box
 *   wait 2s | wait clock 14 | wait hint | wait landed | wait still
 *   hint | pass | keep | solve | next | skip       keep: open the pass question and answer no. skip: tap to hurry the show
 *   home | leave 3s | reload | rotate               leave: the tab goes to the background for a while and comes back
 *   howto | stats | menu | review 1 | sound off | share | close
 *   still suggestions | mark here       a picture (or only a mark in time) with a name
 *   finish solving | finish passing     the rest of the chain, one name or one pass a round
 *   replies late 1.5s                   every answer of the server takes this much longer from now on
 *   replies refused 429 | refused 500 2 the next one (or two) requests are refused | replies cut 2: no connection | replies fine
 *   blackout | blackout 3s              the graphics card is taken away from the page, and given back
 *   repeat 3 { guess far; guess deep }
 */
export type OpenZone = Exclude<Zone, "target">;
export type Who = { name: string } | { rank: number } | { zone: OpenZone } | { answer: true };
export type Until = { kind: "time"; ms: number } | { kind: "clock"; seconds: number } | { kind: "hint" | "landed" | "still" };

export type Replies = { how: "fine" } | { how: "late"; ms: number } | { how: "refused"; status: number; times: number } | { how: "cut"; times: number };

export type Step =
  | { do: "replies"; replies: Replies }
  | { do: "blackout"; ms: number }
  | { do: "cover"; first: boolean }
  | { do: "slides"; skip: boolean }
  | { do: "play"; mode: "random" | "daily" }
  | { do: "guess"; who: Who }
  | { do: "fast"; who: Who[] }
  | { do: "miss" | "typing"; text: string }
  | { do: "wait"; until: Until }
  | { do: "leave"; ms: number }
  | { do: "review"; round: number }
  | { do: "sound"; on: boolean }
  | { do: "still" | "mark"; name: string }
  | { do: "finish"; how: "solving" | "passing" }
  | { do: "resume" | "clear" | "hint" | "pass" | "keep" | "solve" | "next" | "skip" | "home" | "reload" | "rotate" | "howto" | "stats" | "menu" | "share" | "close" };

export interface Line { step: Step; text: string }

const ZONES: readonly OpenZone[] = ["rim", "paint", "midrange", "three", "deep", "far"];
const BARE = new Set(["resume", "clear", "hint", "pass", "keep", "solve", "next", "skip", "home", "reload", "rotate", "howto", "stats", "menu", "share", "close"]);

function whoOf(text: string): Who {
  const word = text.trim();
  if (/^#?\d+$/.test(word)) return { rank: Number(word.replace("#", "")) };
  const zone = word.toLowerCase().replace(/^mid$/, "midrange");
  const known = ZONES.find((other) => other === zone);
  if (known) return { zone: known };
  if (zone === "answer") return { answer: true };
  if (!word) throw new Error("a guess needs a name, a rank such as #38, or a zone");
  return { name: word };
}

/** Somebody typing whatever comes to mind, from far away to close. */
const RUSH: readonly OpenZone[] = ["far", "deep", "far", "three", "deep", "midrange", "three", "far", "paint", "deep"];

function millisecondsOf(text: string): number {
  const found = /^(\d+(?:\.\d+)?)(ms|s)?$/.exec(text.trim());
  if (!found) throw new Error(`"${text}" is not a time such as 2s or 400ms`);
  return Number(found[1]) * (found[2] === "ms" ? 1 : 1000);
}

function untilOf(text: string): Until {
  const [word = "", value = ""] = text.trim().split(/\s+/);
  if (word === "hint" || word === "landed" || word === "still") return { kind: word };
  if (word === "clock") {
    const seconds = Number(value);
    if (!value || !Number.isFinite(seconds)) throw new Error("wait clock needs a number of seconds");
    return { kind: "clock", seconds };
  }
  return { kind: "time", ms: millisecondsOf(text) };
}

function repliesOf([how = "", ...values]: string[]): Replies {
  const [first = "", second = ""] = values;
  if (how === "fine") return { how };
  if (how === "late" && first) return { how, ms: millisecondsOf(first) };
  if (how === "refused" && /^[45]\d\d$/.test(first)) return { how, status: Number(first), times: Number(second) || 1 };
  if (how === "cut") return { how, times: Number(first) || 1 };
  throw new Error("replies are late 1.5s, refused 429, cut or fine");
}

function stepOf(text: string): Step {
  const [word = "", ...others] = text.trim().split(/\s+/);
  const rest = others.join(" ");
  if (BARE.has(word) && !rest) return { do: word } as Step;
  switch (word) {
    case "cover": return { do: "cover", first: rest === "first" };
    case "slides": return { do: "slides", skip: rest === "skip" };
    case "play": if (rest === "random" || rest === "daily") return { do: "play", mode: rest }; break;
    case "guess": return { do: "guess", who: whoOf(rest) };
    case "fast": return { do: "fast", who: /^\d+$/.test(rest) ? Array.from({ length: Number(rest) }, (_, at) => ({ zone: RUSH[at % RUSH.length] as OpenZone })) : rest.split(",").map(whoOf) };
    case "miss": case "typing": if (rest) return { do: word, text: rest }; break;
    case "wait": return { do: "wait", until: untilOf(rest) };
    case "replies": return { do: "replies", replies: repliesOf(others) };
    case "blackout": return { do: "blackout", ms: rest ? millisecondsOf(rest) : 1000 };
    case "leave": return { do: "leave", ms: rest ? millisecondsOf(rest) : 2000 };
    case "review": return { do: "review", round: Number(rest) || 1 };
    case "sound": if (rest === "on" || rest === "off") return { do: "sound", on: rest === "on" }; break;
    case "still": case "mark": if (rest) return { do: word, name: rest.replace(/\s+/g, "-") }; break;
    case "finish": if (rest === "solving" || rest === "passing") return { do: "finish", how: rest }; break;
    default: break;
  }
  throw new Error(`I do not understand "${text.trim()}"`);
}

/** Reads a scenario. Says which line it did not understand. */
export function readScript(source: string): Line[] {
  const cleaned = source.split("\n").map((line) => line.replace(/\/\/.*$/, "")).join("\n");
  const pieces = cleaned.split(/([;{}\n])/).map((piece) => piece.trim()).filter((piece) => piece && piece !== ";");
  let at = 0;
  const block = (inside: boolean): Line[] => {
    const lines: Line[] = [];
    while (at < pieces.length) {
      const piece = pieces[at++] as string;
      if (piece === "}") { if (inside) return lines; throw new Error("a } without its {"); }
      const repeat = /^repeat\s+(\d+)$/.exec(piece);
      if (repeat) {
        if (pieces[at++] !== "{") throw new Error("repeat needs its steps in { }");
        const body = block(true);
        for (let turn = 0; turn < Number(repeat[1]); turn++) lines.push(...body);
      } else lines.push({ step: stepOf(piece), text: piece });
    }
    if (inside) throw new Error("a { without its }");
    return lines;
  };
  return block(false);
}
