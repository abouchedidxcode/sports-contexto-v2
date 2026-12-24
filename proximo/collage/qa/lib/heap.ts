import type { Session } from "./browser";

/** Needs `--js-flags=--heap-snapshot-string-limit=...`, or long texts are cut off in the snapshot. */
export const WHOLE_TEXTS = "--js-flags=--heap-snapshot-string-limit=200000";

interface Snapshot { snapshot: { meta: { node_fields: string[]; node_types: (string[] | string)[]; edge_fields: string[] } }; nodes: number[]; edges: number[]; strings: string[] }

/** How often a text sits in the page's memory: in how many different strings, and how many places point at those. */
export interface Trace { strings: number; pointers: number; examples: string[] }

/** Everything the page's own code can reach, taken after a clean-up, searched for each group of words. */
export async function heapTraces(session: Session, people: ReadonlyMap<string, readonly string[]>): Promise<Map<string, Trace>> {
  const { cdp } = session;
  const parts: string[] = [];
  const keep = ({ chunk }: { chunk: string }): void => { parts.push(chunk); };
  cdp.on("HeapProfiler.addHeapSnapshotChunk", keep);
  await cdp.send("HeapProfiler.collectGarbage");
  await cdp.send("HeapProfiler.takeHeapSnapshot", { reportProgress: false });
  cdp.off("HeapProfiler.addHeapSnapshotChunk", keep);
  const { snapshot, nodes, edges, strings } = JSON.parse(parts.join("")) as Snapshot;
  const { node_fields: fields, node_types: types, edge_fields: edgeFields } = snapshot.meta;
  const [size, kindAt, nameAt, countAt] = [fields.length, fields.indexOf("type"), fields.indexOf("name"), fields.indexOf("edge_count")];
  const kinds = types[kindAt] as string[];
  const text = new Set(["string", "concatenated string", "sliced string"].map((kind) => kinds.indexOf(kind)));
  const [edgeSize, toAt] = [edgeFields.length, edgeFields.indexOf("to_node")];

  const found = new Map<string, Set<number>>();
  for (const [person, words] of people) {
    const wanted = words.map((word) => word.toLowerCase());
    found.set(person, new Set(strings.flatMap((value, index) => { const low = value.toLowerCase(); return wanted.some((word) => low.includes(word)) ? [index] : []; })));
  }
  const holders = new Map<number, string[]>();
  for (const [person, indexes] of found) for (const index of indexes) holders.set(index, [...(holders.get(index) ?? []), person]);
  const nodeOwners = new Map<number, string[]>();
  const traces = new Map<string, Trace>([...people.keys()].map((person) => [person, { strings: 0, pointers: 0, examples: [] }]));
  for (let at = 0; at < nodes.length; at += size) {
    if (!text.has(nodes[at + kindAt] as number)) continue;
    const owners = holders.get(nodes[at + nameAt] as number);
    if (!owners) continue;
    nodeOwners.set(at, owners);
    for (const person of owners) { const trace = traces.get(person) as Trace; trace.strings += 1; if (trace.examples.length < 40) trace.examples.push((strings[nodes[at + nameAt] as number] as string).slice(0, 160)); }
  }
  let edge = 0;
  for (let at = 0; at < nodes.length; at += size) {
    const count = nodes[at + countAt] as number;
    for (let nth = 0; nth < count; nth++, edge += edgeSize) for (const person of nodeOwners.get(edges[edge + toAt] as number) ?? []) (traces.get(person) as Trace).pointers += 1;
  }
  return traces;
}
