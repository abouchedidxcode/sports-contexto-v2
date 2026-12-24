import { existsSync, readdirSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { chromium, webkit, type Browser } from "@playwright/test";

export type EngineName = "chrome" | "safari";

/** No window, no sound, the real graphics card, and nothing but this machine can be reached. */
const CHROME_FLAGS = [
  "--mute-audio", "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist",
  "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1",
];

/** Playwright's folder of browsers. The newest Safari engine in it is used, or none. */
export function safariPath(): string | null {
  const home = path.join(os.homedir(), "Library/Caches/ms-playwright");
  if (!existsSync(home)) return null;
  const found = readdirSync(home).filter((name) => /^webkit-\d+$/.test(name)).sort((one, two) => Number(two.slice(7)) - Number(one.slice(7)))
    .map((name) => path.join(home, name, "pw_run.sh")).find((file) => existsSync(file));
  return found ?? null;
}

export const NO_SAFARI = "SKIPPED: the Safari engine is not installed on this machine (no webkit-* folder in ~/Library/Caches/ms-playwright)";

export async function launch(engine: EngineName, flags: readonly string[] = []): Promise<Browser> {
  if (engine === "chrome") return chromium.launch({ headless: true, channel: "chromium", args: [...CHROME_FLAGS, ...flags] });
  const executablePath = safariPath();
  if (!executablePath) throw new Error(NO_SAFARI);
  return webkit.launch({ headless: true, executablePath });
}

/**
 * Safari's engine has no switch for silence and would play through this computer's speakers. So everything that is connected to the speakers goes
 * through a volume of zero first. The game's own sound graph runs exactly as it would, only the last step is silent. Runs before any page script.
 */
function hush(): void {
  const page = window as unknown as Record<string, unknown>;
  if (page["__hushed"]) return;
  const connect = AudioNode.prototype.connect as (this: AudioNode, target: AudioNode | AudioParam, output?: number, input?: number) => AudioNode;
  const mutes = new WeakMap<BaseAudioContext, GainNode>();
  AudioNode.prototype.connect = function (this: AudioNode, target: AudioNode | AudioParam, output?: number, input?: number): AudioNode {
    if (!(target instanceof AudioDestinationNode) || target.context instanceof OfflineAudioContext) return connect.call(this, target, output ?? 0, ...(input === undefined ? [] : [input]) as [number?]);
    let mute = mutes.get(target.context);
    if (!mute) { mute = target.context.createGain(); mute.gain.value = 0; connect.call(mute, target); mutes.set(target.context, mute); }
    connect.call(this, mute, output ?? 0);
    return target;
  } as typeof AudioNode.prototype.connect;
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (this: HTMLMediaElement): Promise<void> { this.muted = true; this.volume = 0; return play.call(this); };
  if ("speechSynthesis" in window) window.speechSynthesis.speak = (): void => undefined;
  Object.defineProperty(window, "__hushed", { value: true });
}
export const HUSH = `(${hush.toString()})()`;
