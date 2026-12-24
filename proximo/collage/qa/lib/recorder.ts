import { createWriteStream, type WriteStream } from "node:fs";
import type { Session } from "./browser";
import { takeTape, type Tape } from "./sound";

interface Filmed { data: string; metadata: { timestamp?: number }; sessionId: number }
/** One picture the browser really drew. `at` is milliseconds since the epoch, when it was put on screen. */
export interface Frame { at: number; from: number; size: number }
/** Three flashes and clicks made in the same instant at the end of a take: the proof that picture and sound belong together. */
export interface Slate { at: number; clicked: boolean }

/** Films the page as it is drawn, in real time. The page never waits for the camera: a picture that was not drawn in time is simply not there. */
export class Recorder {
  readonly frames: Frame[] = [];
  readonly tapes: Tape[] = [];
  slates: Slate[] = [];
  private written = 0;
  private readonly out: WriteStream;
  private rolling = false;

  constructor(private readonly session: Session, readonly file: string, private readonly quality = 92) {
    this.out = createWriteStream(file);
    session.cdp.on("Page.screencastFrame", (frame) => this.keep(frame));
  }

  private keep({ data, metadata, sessionId }: Filmed): void {
    void this.session.cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => undefined);
    if (!this.rolling) return;
    const picture = Buffer.from(data, "base64");
    this.frames.push({ at: (metadata.timestamp ?? Date.now() / 1000) * 1000, from: this.written, size: picture.length });
    this.written += picture.length;
    this.out.write(picture);
  }

  async start(): Promise<void> {
    this.rolling = true;
    await this.session.cdp.send("Page.startScreencast", { format: "jpeg", quality: this.quality, everyNthFrame: 1 });
  }

  /** Before a reload: the sound would be gone with the page. */
  async saveSound(): Promise<void> {
    const tape = await takeTape(this.session.page);
    if (tape) this.tapes.push(tape);
  }

  /** Flash and click three times in the same animation frame. They are measured in the finished film and then cut off. */
  async slate(): Promise<void> {
    this.slates = await this.session.page.evaluate(async () => {
      const wait = (ms: number): Promise<void> => new Promise((resolve) => { setTimeout(resolve, ms); });
      const card = document.createElement("div");
      card.setAttribute("aria-hidden", "true");
      card.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:#000;pointer-events:none";
      document.documentElement.append(card);
      const out = window.__deck?.out ?? null;
      const gain = out ? out.context.createGain() : null;
      if (out && gain) {
        const tone = out.context.createOscillator();
        tone.type = "square"; tone.frequency.value = 1800; gain.gain.value = 0;
        tone.connect(gain).connect(out.node); tone.start();
      }
      await wait(600);
      const done: { at: number; clicked: boolean }[] = [];
      for (let turn = 0; turn < 3; turn++) {
        await new Promise<void>((resolve) => { requestAnimationFrame(() => {
          card.style.background = "#fff";
          if (out && gain) { const now = out.context.currentTime; gain.gain.setValueAtTime(0.9, now); gain.gain.setValueAtTime(0, now + 0.05); }
          done.push({ at: performance.timeOrigin + performance.now(), clicked: out !== null });
          resolve();
        }); });
        await wait(120);
        requestAnimationFrame(() => { card.style.background = "#000"; });
        await wait(380);
      }
      return done;
    }).catch(() => []);
  }

  async stop(): Promise<void> {
    await this.session.page.waitForTimeout(120);
    await this.session.cdp.send("Page.stopScreencast").catch(() => undefined);
    await this.saveSound();
    this.rolling = false;
    await new Promise<void>((resolve) => { this.out.end(() => resolve()); });
  }
}
