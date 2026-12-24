import type { Page } from "@playwright/test";

/**
 * Writes down everything the page shows, says, stores and looks up, for the safety checks. It never knows what is secret: it notes all of it, and the
 * test process, which knows the answers, goes through the notes afterwards. Too slow for timing runs, so only those checks install it.
 */
export interface Notes {
  /** Every different piece of text that was ever in the page: words, labels, placeholders, announcements. */
  texts: { text: string; at: number }[];
  /** Every text drawn onto a sheet of paper or into the stage, in order. */
  lettering: { text: string; at: number }[];
  /** Every player id the page looked up in one of its tables, and the places in the code that did. */
  lookups: { id: string; count: number; at: number; places: string[] }[];
  /** What the security header stopped. */
  violations: { directive: string; blocked: string; at: number }[];
  /** Names of everything timed: marks, measures, files. */
  timings: string[];
  storage: string;
  dom: string;
}
declare global { interface Window { __spy?: () => Promise<Notes> } }

function spy(): void {
  if (window.__spy || window.top !== window) return;
  const texts = new Map<string, number>();
  const lettering: { text: string; at: number }[] = [];
  const lookups = new Map<string, { count: number; at: number; places: string[] }>();
  const violations: Notes["violations"] = [];
  const now = (): number => performance.timeOrigin + performance.now();

  const note = (text: string | null | undefined): void => { const clean = (text ?? "").replace(/\s+/g, " ").trim(); if (clean && !texts.has(clean)) texts.set(clean, now()); };
  const LABELS = ["aria-label", "placeholder", "title", "alt", "aria-valuetext", "aria-roledescription"];
  const read = (node: Node): void => {
    if (node.nodeType === Node.TEXT_NODE) { const parent = node.parentElement; if (parent && !["SCRIPT", "STYLE", "NOSCRIPT"].includes(parent.tagName)) note(node.textContent); return; }
    if (!(node instanceof Element) || ["SCRIPT", "STYLE", "NOSCRIPT"].includes(node.tagName)) return;
    for (const label of LABELS) note(node.getAttribute(label));
    /* Words split into spans by the page are read as one line too, as they stand on the screen. */
    if (node.childElementCount > 0 && node instanceof HTMLElement && (node.textContent ?? "").length < 200) for (const line of node.innerText.split("\n")) note(line);
    node.childNodes.forEach(read);
  };
  const watch = (): void => {
    read(document.documentElement);
    new MutationObserver((changes) => { for (const change of changes) { if (change.type === "childList") change.addedNodes.forEach(read); else read(change.target); } })
      .observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: LABELS });
  };
  if (document.documentElement) watch(); else document.addEventListener("readystatechange", watch, { once: true });

  for (const Pen of [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D]) {
    if (!Pen) continue;
    for (const name of ["fillText", "strokeText"] as const) {
      const real = Pen.prototype[name] as (this: unknown, text: string, ...rest: number[]) => void;
      (Pen.prototype as unknown as Record<string, unknown>)[name] = function (this: unknown, text: string, ...rest: number[]): void { if (lettering.length < 20_000) lettering.push({ text: String(text), at: now() }); real.call(this, text, ...rest); };
    }
  }

  /* An id looks like tim-duncan. Tables are asked with it, so whoever asks for a player nobody has named yet knows too much. */
  const ID = /^[a-z][a-z0-9]*(-[a-z0-9]+)+$/;
  /* Names of the functions on the way there. Line numbers would change with every save on the development server. */
  const place = (): string => (new Error().stack ?? "").split("\n").slice(5, 11).map((line) => /at (?:async )?(?:new )?([\w$.<>]+) \(/.exec(line)?.[1] ?? "unnamed").join(" < ");
  const asked = (key: unknown): void => {
    if (typeof key !== "string" || key.length < 6 || key.length > 40 || !ID.test(key)) return;
    let known = realGet.call(lookups, key) as { count: number; at: number; places: string[] } | undefined;
    if (!known) { known = { count: 0, at: now(), places: [] }; realSet.call(lookups, key, known); }
    known.count += 1;
    if (known.count > 80 && known.count % 8 !== 0) return;
    const here = place();
    if (!known.places.includes(here) && known.places.length < 60) known.places.push(here);
  };
  const realGet = Map.prototype.get;
  const realHas = Map.prototype.has;
  const realSet = Map.prototype.set;
  const setHas = Set.prototype.has;
  lookups.get = realGet; lookups.has = realHas;
  let busy = false;
  const guarded = (key: unknown): void => { if (busy) return; busy = true; try { asked(key); } finally { busy = false; } };
  Map.prototype.get = function <K, V>(this: Map<K, V>, key: K): V | undefined { guarded(key); return realGet.call(this, key) as V | undefined; };
  Map.prototype.has = function <K, V>(this: Map<K, V>, key: K): boolean { guarded(key); return realHas.call(this, key); };
  Set.prototype.has = function <T>(this: Set<T>, value: T): boolean { guarded(value); return setHas.call(this, value); };

  document.addEventListener("securitypolicyviolation", (event) => violations.push({ directive: event.effectiveDirective, blocked: `${event.blockedURI} ${event.sourceFile ?? ""}:${event.lineNumber}`, at: now() }));

  const storage = async (): Promise<string> => {
    const kept: Record<string, unknown> = { cookies: document.cookie, url: location.href, title: document.title, history: history.state as unknown };
    try { kept["local"] = { ...localStorage }; kept["session"] = { ...sessionStorage }; } catch { /* switched off */ }
    try { kept["databases"] = (await indexedDB.databases()).map((database) => database.name); } catch { /* not told */ }
    try { const names = await caches.keys(); kept["caches"] = await Promise.all(names.map(async (name) => (await (await caches.open(name)).keys()).map((request) => request.url))); } catch { /* not told */ }
    return JSON.stringify(kept);
  };
  Object.defineProperty(window, "__spy", { value: async (): Promise<Notes> => ({
    texts: [...texts].map(([text, at]) => ({ text, at })), lettering: [...lettering], lookups: [...lookups.entries()].map(([id, about]) => ({ id, ...about })), violations: [...violations],
    timings: performance.getEntries().map((entry) => `${entry.entryType}:${entry.name}`), storage: await storage(), dom: document.documentElement.outerHTML + [...document.querySelectorAll("input, textarea")].map((field) => (field as HTMLInputElement).value).join("|"),
  }) });
}

export const SPY = `(${spy.toString()})()`;
export async function notesOf(page: Page): Promise<Notes> {
  const notes = await page.evaluate(() => window.__spy?.() ?? null);
  if (!notes) throw new Error("the page was opened without the spy");
  return notes;
}
