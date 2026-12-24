import { AnyMap, originalPositionFor, type TraceMap } from "@jridgewell/trace-mapping";
import type { Session } from "./browser";
import type { Block } from "./arrays";
import type { Sheet } from "./graphics";

/** Who keeps 2D sheets, and how many of them. */
export interface Holder { who: string; count: number; bytes: number }

const maps = new Map<string, Promise<TraceMap | null>>();
/** Source maps exist on the development server only. */
const mapOf = (script: string): Promise<TraceMap | null> => {
  const known = maps.get(script);
  if (known) return known;
  const loading = fetch(`${script}.map`).then(async (reply) => (reply.ok ? (new AnyMap(await reply.text()) as unknown as TraceMap) : null), () => null);
  maps.set(script, loading);
  return loading;
};

/** Both engines: `at name (http://…/file.js:1:2)` and `name@http://…/file.js:1:2`. */
const FRAME = /(?:at (?:async )?(?:([^\s(]+) \()?|([^\s@]*)@)(https?:\/\/[^\s)]+):(\d+):(\d+)/;

/** One place in a script as the game's own file and line, or null when it is a library's, the framework's or the bench's. */
export async function placeOf(script: string, row: number, column: number, name: string): Promise<string | null> {
  if (!script.includes("/_next/")) return null;
  const map = await mapOf(script);
  if (!map) return `${name} ${script.split("/").pop()}:${row}:${column}`.trim();
  const place = originalPositionFor(map, { line: row, column: Math.max(0, column - 1) });
  const source = place.source?.replace(/^.*?((?:collage|components|lib|app|engine)\/)/, "$1");
  if (!source || /node_modules|webpack|turbopack|^node:/.test(place.source ?? "") || /\/qa\//.test(source)) return null;
  return `${name || place.name || ""} ${source}:${place.line ?? 0}`.trim();
}

/** The calls inside the game that led here, nearest first: `drawn collage/cast/cut/board.ts:8`. */
export async function trail(stack: string, length: number): Promise<string[]> {
  const found: string[] = [];
  for (const line of stack.split("\n")) {
    const frame = FRAME.exec(line);
    if (!frame) continue;
    const [, chrome, safari, script = "", row = "1", column = "1"] = frame;
    const place = await placeOf(script, Number(row), Number(column), chrome ?? safari ?? "");
    if (place) found.push(place);
    if (found.length >= length) break;
  }
  return found;
}

const clean = async (session: Session): Promise<void> => { if (!session.isSafari) for (let turn = 0; turn < 3; turn++) await session.cdp.send("HeapProfiler.collectGarbage").catch(() => undefined); };

async function grouped(items: readonly { bytes: number; stack: string }[], length: number): Promise<Holder[]> {
  const groups = new Map<string, Holder>();
  for (const { bytes, stack } of items) {
    const who = (await trail(stack, length)).join(" < ") || "somebody outside the game";
    const group = groups.get(who) ?? { who, count: 0, bytes: 0 };
    group.count += 1;
    group.bytes += bytes;
    groups.set(who, group);
  }
  return [...groups.values()].sort((one, two) => two.bytes - one.bytes);
}

/** Everybody who still keeps 2D sheets, biggest first. In Chrome the garbage is thrown out before, so what is left is really held. */
export async function holders(session: Session, length = 3): Promise<Holder[]> {
  await clean(session);
  const sheets = await session.page.evaluate(() => window.__sheets?.() ?? []) as Sheet[];
  return grouped(sheets.map(({ width, height, stack }) => ({ bytes: width * height * 4, stack })), length);
}

/** Everybody who made big typed arrays: all of them, and the ones still held. Needs `ARRAYS` in the page. */
export async function makers(session: Session, length = 3): Promise<{ made: Holder[]; held: Holder[] }> {
  await clean(session);
  const blocks = await session.page.evaluate(() => window.__blocks?.() ?? []) as Block[];
  return { made: await grouped(blocks, length), held: await grouped(blocks.filter(({ held }) => held), length) };
}
