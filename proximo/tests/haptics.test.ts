import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HAPTICS_KEY, hapticsEnabled, keyHaptic, parseHaptics, resetHapticsForTests, setHapticsEnabled } from "@/lib/client/haptics";
import { clueSentence } from "@/components/arcade/linkText";

interface Fake { style: { cssText: string }; setAttribute: () => void; click: () => void; isConnected: boolean; [key: string]: unknown }

const define = (name: string, value: unknown): void => { Object.defineProperty(globalThis, name, { value, configurable: true, writable: true }); };

function installBrowser(options: { vibrate?: (pattern: number) => boolean; switchSupport?: boolean; storage?: "ok" | "blocked" }): { store: Map<string, string>; created: Fake[]; clicks: { count: number } } {
  const store = new Map<string, string>();
  const blocked = options.storage === "blocked";
  const clicks = { count: 0 };
  const created: Fake[] = [];
  define("window", {
    localStorage: {
      getItem: (key: string): string | null => { if (blocked) throw new Error("blocked"); return store.get(key) ?? null; },
      setItem: (key: string, value: string): void => { if (blocked) throw new Error("blocked"); store.set(key, value); },
    },
  });
  define("navigator", options.vibrate ? { vibrate: options.vibrate } : {});
  define("CSS", { supports: () => options.switchSupport === true });
  define("document", {
    createElement: (): Fake => { const el: Fake = { style: { cssText: "" }, setAttribute: () => undefined, click: () => { clicks.count += 1; }, isConnected: true }; created.push(el); return el; },
    body: { append: () => undefined },
  });
  return { store, created, clicks };
}

describe("haptics setting", () => {
  beforeEach(() => resetHapticsForTests());
  afterEach(() => { for (const name of ["window", "navigator", "CSS", "document"]) delete (globalThis as Record<string, unknown>)[name]; });

  it("parses the stored value and defaults to on", () => {
    expect(parseHaptics(null)).toBe(true);
    expect(parseHaptics("on")).toBe(true);
    expect(parseHaptics("off")).toBe(false);
    expect(parseHaptics("junk")).toBe(true);
  });

  it("persists the choice and reads it back", () => {
    const browser = installBrowser({});
    expect(hapticsEnabled()).toBe(true);
    setHapticsEnabled(false);
    expect(browser.store.get(HAPTICS_KEY)).toBe("off");
    resetHapticsForTests();
    expect(hapticsEnabled()).toBe(false);
    setHapticsEnabled(true);
    expect(browser.store.get(HAPTICS_KEY)).toBe("on");
  });

  it("never throws when storage is blocked", () => {
    installBrowser({ storage: "blocked" });
    expect(hapticsEnabled()).toBe(true);
    expect(() => setHapticsEnabled(false)).not.toThrow();
    expect(hapticsEnabled()).toBe(false);
  });
});

describe("keyHaptic", () => {
  beforeEach(() => resetHapticsForTests());
  afterEach(() => { for (const name of ["window", "navigator", "CSS", "document"]) delete (globalThis as Record<string, unknown>)[name]; });

  it("vibrates once per key on Android and a little less for repeat ticks", () => {
    const vibrate = vi.fn(() => true);
    installBrowser({ vibrate });
    keyHaptic();
    expect(vibrate).toHaveBeenCalledTimes(1);
    expect(vibrate).toHaveBeenLastCalledWith(8);
    keyHaptic(true);
    expect(vibrate).toHaveBeenLastCalledWith(4);
  });

  it("does nothing when the setting is off", () => {
    const vibrate = vi.fn(() => true);
    installBrowser({ vibrate });
    setHapticsEnabled(false);
    keyHaptic();
    expect(vibrate).not.toHaveBeenCalled();
  });

  it("uses the iOS switch trick when vibrate is missing and the browser supports switches", () => {
    const { clicks, created } = installBrowser({ switchSupport: true });
    keyHaptic();
    expect(clicks.count).toBe(1);
    expect(created.length).toBe(2);
    keyHaptic();
    expect(clicks.count).toBe(2);
    expect(created.length).toBe(2);
    keyHaptic(true);
    expect(clicks.count).toBe(2);
  });

  it("stays silent where neither vibrate nor switch controls exist", () => {
    const { clicks } = installBrowser({ switchSupport: false });
    expect(() => keyHaptic()).not.toThrow();
    expect(clicks.count).toBe(0);
  });

  it("swallows errors from the platform", () => {
    installBrowser({ vibrate: () => { throw new Error("denied"); } });
    expect(() => keyHaptic()).not.toThrow();
  });
});

describe("clueSentence", () => {
  it("names the earlier player's round after the fact about the mystery player", () => {
    expect(clueSentence("Went to Kentucky, like Devin Booker", 1)).toBe("Went to Kentucky, like Devin Booker (Player\u00a01)");
    expect(clueSentence("Entered the league in the same year as Kevin Durant", 2)).toBe("Entered the league in the same year as Kevin Durant (Player\u00a02)");
  });
  it("keeps a trailing team note last", () => {
    expect(clueSentence("Teammates with Dwyane Wade (Heat 2010-14)", 3)).toBe("Teammates with Dwyane Wade (Player\u00a03) (Heat 2010-14)");
  });
  it("never leads with Player N", () => {
    expect(clueSentence("Is from Canada, like Steve Nash", 4)).not.toMatch(/^Player/);
  });
});
