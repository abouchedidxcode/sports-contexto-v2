import type { Session } from "./browser";
import { placeOf, type Holder } from "./blame";

interface Node { callFrame: { functionName: string; url: string; lineNumber: number; columnNumber: number }; selfSize: number; children: Node[] }

/**
 * Everything the page's scripts put on their own heap, thrown away or not, by the line that did it. Chrome looks at one piece in every 16 KB, so
 * small makers are guesses and big ones are close. The page must have been started with it: call this before the first script runs.
 */
export async function watchObjects(session: Session): Promise<() => Promise<Holder[]>> {
  await session.cdp.send("HeapProfiler.enable");
  await session.cdp.send("HeapProfiler.startSampling", { samplingInterval: 16_384, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
  return async () => {
    const { profile } = await session.cdp.send("HeapProfiler.stopSampling") as unknown as { profile: { head: Node } };
    const groups = new Map<string, Holder>();
    /* A library's work is put on the account of the line of the game that asked for it. */
    const visit = async (node: Node, caller: string): Promise<void> => {
      const { url, functionName, lineNumber, columnNumber } = node.callFrame;
      const own = url ? await placeOf(url, lineNumber + 1, columnNumber + 1, functionName) : null;
      const who = own ?? caller;
      if (node.selfSize > 0) {
        const group = groups.get(who) ?? { who, count: 0, bytes: 0 };
        group.count += 1;
        group.bytes += node.selfSize;
        groups.set(who, group);
      }
      for (const child of node.children) await visit(child, who);
    };
    await visit(profile.head, "somebody outside the game");
    return [...groups.values()].sort((one, two) => two.bytes - one.bytes);
  };
}
