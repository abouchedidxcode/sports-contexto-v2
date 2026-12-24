import { act, createElement, type ReactElement } from "react";
import { vi } from "vitest";

/**
 * Runs a React hook without a browser. The hook's component draws nothing, so all React needs is something that looks like a document and like an
 * empty box in it. Effects, state and refs are React's own.
 */
class Box extends EventTarget {
  readonly nodeType = 1;
  readonly tagName = "DIV";
  readonly nodeName = "DIV";
  readonly namespaceURI = "http://www.w3.org/1999/xhtml";
  readonly childNodes: unknown[] = [];
  readonly style: Record<string, unknown> = {};
  firstChild = null;
  lastChild = null;
  nextSibling = null;
  parentNode = null;
  textContent = "";
  constructor(readonly ownerDocument: unknown) { super(); }
  setAttribute(): void { /* only asked to find out which events this browser knows */ }
  appendChild(node: unknown): unknown { this.childNodes.push(node); return node; }
  removeChild(node: unknown): unknown { this.childNodes.splice(this.childNodes.indexOf(node), 1); return node; }
  insertBefore(node: unknown): unknown { return this.appendChild(node); }
}

export interface FakePage { storage: Map<string, string>; window: EventTarget & Record<string, unknown> }

/** A window with storage that can be looked into. Call it before the hook's module touches `window`. */
export function fakePage(saved: Record<string, unknown> = {}): FakePage {
  const storage = new Map(Object.entries(saved).map(([key, value]) => [key, JSON.stringify(value)]));
  const document = Object.assign(new EventTarget(), { nodeType: 9, hidden: false, visibilityState: "visible", activeElement: null, documentElement: null, body: null, defaultView: null as unknown, createElement: (): Box => new Box(document) });
  const localStorage = { getItem: (key: string) => storage.get(key) ?? null, setItem: (key: string, value: string) => { storage.set(key, value); }, removeItem: (key: string) => { storage.delete(key); } };
  const window = Object.assign(new EventTarget(), {
    document, localStorage, HTMLIFrameElement: class {}, location: { search: "", href: "http://localhost/collage" }, matchMedia: () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }),
    setTimeout: (...args: Parameters<typeof setTimeout>) => setTimeout(...args), clearTimeout: (id: number) => clearTimeout(id), setInterval: (...args: Parameters<typeof setInterval>) => setInterval(...args), clearInterval: (id: number) => clearInterval(id),
  }) as unknown as FakePage["window"];
  document.defaultView = window;
  vi.stubGlobal("window", window);
  vi.stubGlobal("document", document);
  vi.stubGlobal("localStorage", localStorage);
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  return { storage, window };
}

export interface Hooked<T> {
  /** What the hook returned last. */
  readonly now: T;
  /** Everything it ever returned, oldest first: nothing that was only there for a moment is missed. */
  readonly seen: readonly T[];
  again(): Promise<void>;
  /** Lets the hook react to whatever happens in `work`. */
  doing(work: () => void | Promise<void>): Promise<void>;
  gone(): Promise<void>;
}

export async function hooked<T>(use: () => T): Promise<Hooked<T>> {
  const { createRoot } = await import("react-dom/client");
  const seen: T[] = [];
  const Probe = (): null => { seen.push(use()); return null; };
  const draw = (): ReactElement => createElement(Probe);
  const root = createRoot(new Box(document) as unknown as Element);
  await act(async () => { root.render(draw()); });
  return {
    get now() { return seen[seen.length - 1] as T; },
    seen,
    again: () => act(async () => { root.render(draw()); }),
    doing: (work) => act(async () => { await work(); }),
    gone: () => act(async () => { root.unmount(); }),
  };
}

/** Lets promises that are already settled run on. */
export const settle = (turns = 8): Promise<void> => act(async () => { for (let turn = 0; turn < turns; turn++) await Promise.resolve(); });
