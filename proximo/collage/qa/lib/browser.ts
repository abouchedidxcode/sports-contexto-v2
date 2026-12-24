import type { Browser, BrowserContext, CDPSession, Page } from "@playwright/test";
import type { Quality } from "../../contract";
import { phoneAgent, SAFARI_AGENT, type Device } from "./devices";
import { HUSH, launch, type EngineName } from "./engines";
import { installWitness } from "./witness";

export const DEV_SERVER = process.env.COLLAGE_BASE ?? "http://localhost:3310";

/** Kilobits a second and round trip. "phone" is a normal connection in town, "slow" the edge of coverage. */
export const NETWORKS = {
  phone: { downKbit: 12_000, upKbit: 4_000, rttMs: 70 },
  slow: { downKbit: 1_600, upKbit: 750, rttMs: 150 },
} as const;
export type NetworkName = keyof typeof NETWORKS;

export interface OpenOptions {
  device: Device;
  /** safari: the engine every iPhone runs. It cannot be filmed, slowed down or looked into, only played and photographed. */
  engine?: EngineName;
  base?: string;
  path?: string;
  calm?: boolean;
  quality?: Quality;
  query?: Record<string, string>;
  /** The operating system's reduced motion setting, not the page's own switch. */
  reducedMotion?: boolean;
  /** 4 means a processor four times slower. The graphics card is never slowed. */
  throttle?: number;
  network?: NetworkName;
  /** Keep the how-to-play slides that open by themselves on a first visit. */
  firstVisit?: boolean;
  /** Frames of the recorder arrive at the device's own pixel ratio. */
  recording?: boolean;
  /** Extra browser flags. */
  flags?: string[];
  /** Runs in every page before anything else. */
  before?: string[];
  /** The game's scripts with a piece of text exchanged on the way to this browser: to try a suggested change without touching anybody's file. */
  changes?: readonly Change[];
}
export interface Change { from: string; to: string }

export type TroubleKind = "page" | "console" | "request" | "reload" | "outside";
export interface Trouble { kind: TroubleKind; text: string; at: number }

/** A visitor of its own: the server counts requests per address, so runs side by side do not use up each other's allowance. */
const newAddress = (): string => {
  const block = ["192.0.2", "198.51.100", "203.0.113"][Math.floor(Math.random() * 3)] as string;
  return `${block}.${1 + Math.floor(Math.random() * 254)}`;
};

/** Hot reload messages that would change the page under a recording. Everything else the page needs to start. */
const SAVES = new Set(["turbopack-message", "building", "built", "serverComponentChanges", "clientChanges", "middlewareChanges", "serverOnlyChanges", "reloadPage", "addedPage", "removedPage", "devPagesManifestUpdate", "staticParamsChanged"]);
const typeOf = (message: string): string => /"type"\s*:\s*"([^"]+)"/.exec(message.slice(0, 200))?.[1] ?? "";

/** The team saves files all day. Without this the page would reload in the middle of a take. */
async function shieldFromSaves(page: Page): Promise<void> {
  await page.routeWebSocket(/_next\/(webpack-)?hmr/, (socket) => {
    const server = socket.connectToServer();
    server.onMessage((message) => { if (typeof message !== "string" || !SAVES.has(typeOf(message))) socket.send(message); });
  });
}

/** The development server's own badge sits on top of the game. No player ever sees it, and what it would say is reported as trouble instead. */
const NO_BADGE = `(() => { try { const sheet = new CSSStyleSheet(); sheet.replaceSync("nextjs-portal { display: none !important }"); document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]; } catch {} })()`;

export class Session {
  readonly trouble: Trouble[] = [];
  /** Main page loads so far. A take asks for its own, any other is a reload nobody wanted. */
  loads = 0;
  expectedLoads = 1;

  private constructor(readonly browser: Browser, readonly context: BrowserContext, readonly page: Page, private readonly tools: CDPSession | null, readonly options: OpenOptions, readonly address: string) {}

  /** Chrome's own instruments. */
  get cdp(): CDPSession {
    if (!this.tools) throw new Error("this needs Chrome, Safari's engine has no such instrument");
    return this.tools;
  }
  get isSafari(): boolean { return this.options.engine === "safari"; }

  get device(): Device { return this.options.device; }
  get base(): string { return this.options.base ?? DEV_SERVER; }

  /** Opens a browser without loading the page yet. */
  static async open(options: OpenOptions): Promise<Session> {
    const { device, engine = "chrome" } = options;
    const browser = await launch(engine, [...(options.recording && device.scale > 1 ? [`--force-device-scale-factor=${device.scale}`] : []), ...(options.flags ?? [])]);
    const address = newAddress();
    const context = await browser.newContext({
      viewport: { width: device.width, height: device.height }, deviceScaleFactor: device.scale, isMobile: device.touch, hasTouch: device.touch,
      reducedMotion: options.reducedMotion ? "reduce" : "no-preference", extraHTTPHeaders: { "x-forwarded-for": address },
      ...(device.touch ? { userAgent: engine === "safari" ? SAFARI_AGENT : phoneAgent(browser.version()) } : {}),
    });
    if (engine === "safari") await context.addInitScript({ content: HUSH });
    /* The transpiler names functions with a helper that does not exist in the page. */
    await context.addInitScript({ content: "globalThis.__name ??= (value) => value;" });
    await context.addInitScript({ content: NO_BADGE });
    if (!options.firstVisit) await context.addInitScript({ content: `try { localStorage.getItem("proximo:v3:seen-howto") ?? localStorage.setItem("proximo:v3:seen-howto", "true"); } catch {}` });
    for (const content of options.before ?? []) await context.addInitScript({ content });
    await installWitness(context);
    const page = await context.newPage();
    const session = new Session(browser, context, page, engine === "chrome" ? await context.newCDPSession(page) : null, options, address);
    session.listen();
    await shieldFromSaves(page);
    if (engine === "safari") await page.route((url) => url.hostname !== new URL(session.base).hostname, (route) => route.abort());
    if (options.changes?.length) await session.changeScripts(options.changes);
    if (options.throttle && options.throttle > 1) await session.cdp.send("Emulation.setCPUThrottlingRate", { rate: options.throttle });
    if (options.network) await session.slowNetwork(options.network);
    return session;
  }

  async slowNetwork(name: NetworkName | null): Promise<void> {
    const line = name ? NETWORKS[name] : null;
    await this.cdp.send("Network.enable");
    await this.cdp.send("Network.emulateNetworkConditions", line
      ? { offline: false, latency: line.rttMs, downloadThroughput: (line.downKbit * 1000) / 8, uploadThroughput: (line.upKbit * 1000) / 8 }
      : { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  }

  /** Pieces of text that were found and exchanged so far. A change nobody found changes nothing, and the run must say so. */
  readonly changed = new Set<Change>();
  private async changeScripts(changes: readonly Change[]): Promise<void> {
    await this.page.route(/\/_next\/static\/.*\.js/, async (route) => {
      const reply = await route.fetch().catch(() => null);
      if (!reply) return route.continue();
      let text = await reply.text();
      for (const change of changes) if (text.includes(change.from)) { text = text.replaceAll(change.from, change.to); this.changed.add(change); }
      return route.fulfill({ response: reply, body: text });
    });
  }

  get url(): string {
    const { path = "/collage", calm, quality, query = {} } = this.options;
    const search = new URLSearchParams({ ...(calm ? { calm: "1" } : {}), ...(quality ? { quality } : {}), ...query }).toString();
    return `${this.base}${path}${search ? `?${search}` : ""}`;
  }

  async load(): Promise<void> {
    await this.page.goto(this.url, { waitUntil: "domcontentloaded", timeout: 60_000 });
    if (this.isSafari && !(await this.page.evaluate(() => "__hushed" in window))) { await this.close(); throw new Error("Safari's engine could not be silenced, so it was closed at once"); }
  }

  /** A reload the take asked for. */
  async reload(): Promise<void> {
    this.expectedLoads += 1;
    await this.page.reload({ waitUntil: "domcontentloaded", timeout: 60_000 });
  }

  note(kind: TroubleKind, text: string): void {
    this.trouble.push({ kind, text: text.replace(/\s+/g, " ").slice(0, 600), at: Date.now() });
  }

  private listen(): void {
    const { page } = this;
    page.on("pageerror", (error) => this.note("page", error.message));
    page.on("console", (message) => { if (message.type() === "error") this.note("console", message.text()); });
    page.on("domcontentloaded", () => {
      if (page.url() === "about:blank") return;
      this.loads += 1;
      if (this.loads > this.expectedLoads) { this.expectedLoads = this.loads; this.note("reload", `the page loaded again by itself: ${page.url()}`); }
    });
    page.on("requestfailed", (request) => {
      const why = request.failure()?.errorText ?? "";
      if (/ERR_ABORTED/.test(why)) return;
      this.note(new URL(request.url()).hostname === new URL(this.base).hostname ? "request" : "outside", `${request.method()} ${request.url()} ${why}`);
    });
    page.on("response", (response) => { if (response.status() >= 400) this.note("request", `${response.request().method()} ${response.url()} answered ${response.status()}`); });
  }

  /** Real trouble only: requests to other sites are blocked on purpose and the browser repeats a failed request on its console. */
  get problems(): string[] {
    const counts = new Map<string, number>();
    for (const { kind, text } of this.trouble) {
      if (kind === "outside" || (kind === "console" && /Failed to load resource|googletagmanager|google-analytics/.test(text))) continue;
      const line = `${kind}: ${text}`;
      counts.set(line, (counts.get(line) ?? 0) + 1);
    }
    return [...counts].map(([line, count]) => (count > 1 ? `${line} (${count} times)` : line));
  }

  async close(): Promise<void> {
    await this.browser.close().catch(() => undefined);
  }
}
