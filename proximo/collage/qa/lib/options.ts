import { existsSync, readFileSync } from "node:fs";
import type { Quality } from "../../contract";
import { DEV_SERVER, type Change, type NetworkName, type OpenOptions } from "./browser";
import { deviceNamed } from "./devices";
import type { EngineName } from "./engines";
import { PRESETS } from "./presets";
import { readScript, type Line } from "./script";

/** Words and `--flags` of a command line. `--flag value` and bare `--flag` both work. */
export class Options {
  readonly words: string[] = [];
  private readonly flags = new Map<string, string>();

  constructor(argv: readonly string[], bare: readonly string[] = ["calm", "quiet", "busy", "keep", "first", "heads", "no-heads", "all", "plant", "sound", "fast", "news", "cost", "open", "clip"]) {
    for (let at = 0; at < argv.length; at++) {
      const word = argv[at] as string;
      if (!word.startsWith("--")) { this.words.push(word); continue; }
      const [name = "", inline] = word.slice(2).split("=", 2);
      const next = argv[at + 1];
      if (inline !== undefined) this.flags.set(name, inline);
      else if (!bare.includes(name) && next !== undefined && !next.startsWith("--")) { this.flags.set(name, next); at += 1; }
      else this.flags.set(name, "yes");
    }
  }

  has(name: string): boolean { return this.flags.has(name); }
  text(name: string, otherwise: string): string { return this.flags.get(name) ?? otherwise; }
  maybe(name: string): string | undefined { return this.flags.get(name); }
  number(name: string, otherwise: number): number { const value = Number(this.flags.get(name)); return this.flags.has(name) && Number.isFinite(value) ? value : otherwise; }

  /** `--on dev` (default), `--on preview` for the production build of the last good commit, or an address. */
  get base(): string { return this.baseOr("dev"); }
  /** The same with another default: sizes, memory and speed mean nothing on the development server. */
  baseOr(otherwise: "dev" | "preview"): string {
    const on = this.text("on", otherwise);
    return on === "dev" ? DEV_SERVER : on === "preview" ? "http://localhost:3320" : on.replace(/\/(collage)?\/?$/, "");
  }

  /** Everything about the browser that a command line can choose. */
  get browser(): OpenOptions { return this.browserFor("chrome"); }
  browserFor(otherwise: EngineName): OpenOptions {
    const quality = this.maybe("quality");
    if (quality && !["low", "mid", "high"].includes(quality)) throw new Error("--quality is low, mid or high");
    const network = this.maybe("network");
    if (network && !["phone", "slow"].includes(network)) throw new Error("--network is phone or slow");
    const engine = this.text("engine", otherwise);
    if (engine !== "chrome" && engine !== "safari") throw new Error("--engine is chrome or safari");
    return {
      device: deviceNamed(this.text("device", engine === "safari" ? "iphone" : "phone")), base: this.base, engine, ...(this.has("calm") ? { calm: true, reducedMotion: true } : {}), ...(quality ? { quality: quality as Quality } : {}),
      ...(network ? { network: network as NetworkName } : {}), throttle: this.number("throttle", 1), ...(this.has("with") ? { before: [readFileSync(this.text("with", ""), "utf8")] } : {}),
      ...(this.has("change") ? { changes: JSON.parse(readFileSync(this.text("change", ""), "utf8")) as Change[] } : {}),
    };
  }
}

export interface Scenario { name: string; seed: string; lines: Line[]; firstVisit: boolean }

/** A preset by name, a file, or the steps themselves in quotes. */
export function scenarioFrom(word: string, options: Options): Scenario {
  const preset = PRESETS[word];
  const source = preset ? preset.script : existsSync(word) ? readFileSync(word, "utf8") : word;
  const lines = readScript(source);
  if (lines.length === 0) throw new Error("nothing to play");
  const opening = lines[0]?.step.do === "cover" ? [] : readScript(lines.some(({ step }) => step.do === "play" || step.do === "resume") ? "cover" : "cover; play random");
  const seed = options.text("seed", preset?.seed ?? "bench-1");
  return {
    name: preset ? word : options.text("name", "own"), seed: seed === "any" ? `any-${Date.now().toString(36)}` : seed, lines: [...opening, ...lines],
    firstVisit: lines.some(({ step }) => step.do === "cover" && step.first),
  };
}
