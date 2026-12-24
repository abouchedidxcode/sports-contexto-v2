import { watchObjects } from "../lib/allocations";
import { ARRAYS } from "../lib/arrays";
import { holders, makers, type Holder } from "../lib/blame";
import { Session } from "../lib/browser";
import { megabytes } from "../lib/footprint";
import { GRAPHICS } from "../lib/graphics";
import { scenarioFrom, type Options } from "../lib/options";
import { ownerLine, ownersOf } from "../lib/owners";
import { Player } from "../lib/player";
import { Run } from "../lib/stamp";

const sum = (list: readonly Holder[]): number => list.reduce((total, { bytes }) => total + bytes, 0);

/**
 * `heavy ["cover; wait 4s"]`: who fills the page's memory? Names the source lines that made objects, big arrays and 2D sheets, everything they ever
 * made and what they still hold after a clean-up, and who holds room on the graphics card. Chrome on the development server, because only that one knows file names.
 */
export async function heavy(options: Options): Promise<number> {
  const scenario = scenarioFrom(options.words[0] ?? "cover; wait 5s", options);
  const run = new Run(`heavy-${scenario.name}`, options.base);
  const session = await Session.open({ ...options.browser, before: [GRAPHICS, ARRAYS, ...(options.browser.before ?? [])] });
  const player = new Player(session, { seed: scenario.seed });
  try {
    await player.deal(scenario.lines);
    const objectsMade = await watchObjects(session);
    await player.start();
    await player.play(scenario.lines);
    const objects = await objectsMade();
    const card = await ownersOf(session.page);
    const { made, held } = await makers(session);
    const sheets = await holders(session);
    const heap = await session.cdp.send("Runtime.getHeapUsage") as { usedSize: number; totalSize: number; backingStorageSize?: number };
    const list = (title: string, who: readonly Holder[]): string[] => [title, ...who.filter(({ bytes }) => bytes > 300_000).slice(0, 16).map((item) => `  ${String(megabytes(item.bytes)).padStart(6)} MB in ${item.count}: ${item.who}`)];
    const lines = [
      `the page's own objects ${megabytes(heap.usedSize)} MB, arrays outside them ${megabytes(heap.backingStorageSize ?? 0)} MB, after a clean-up`,
      ...list(`objects ever made, about ${megabytes(sum(objects))} MB. Safari keeps the room they took long after they are gone:`, objects),
      ...list(`big arrays still held, ${megabytes(sum(held))} MB:`, held), ...list(`big arrays ever made, ${megabytes(sum(made))} MB:`, made), ...list(`2D sheets still held, ${megabytes(sum(sheets))} MB:`, sheets),
      `on the graphics card, ${megabytes(card.reduce((total, { textures, buffers }) => total + textures + buffers, 0))} MB, the canvas itself left out:`, ...card.filter(({ textures, buffers }) => textures + buffers > 300_000).slice(0, 24).map((owner) => `  ${ownerLine(owner)}`),
    ];
    for (const line of lines) run.say(line);
    run.text("report.md", [`# Who fills the page's memory: ${scenario.lines.map(({ text }) => text).join("; ")}`, "", run.caption, "", "```", ...lines, "```", ""].join("\n"));
  } finally { await session.close(); }
  return 0;
}
