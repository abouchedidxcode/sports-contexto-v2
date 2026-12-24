import { afterEach, describe, expect, it } from "vitest";
import { applyKey, BACKSPACE_ROW, LETTER_ROWS, MAX_QUERY_LENGTH } from "@/lib/client/keyboardInput";
import { KEYBOARD_STORAGE_KEY, keyboardSrc, parseKeyboardParam, persistKeyboardChoice, readKeyboardMode, resolveKeyboardMode } from "@/lib/client/keyboardFlag";

const letter = (char: string) => ({ kind: "char", char }) as const;

describe("applyKey", () => {
  it("appends letters", () => { expect(applyKey("le", letter("b"))).toBe("leb"); });
  it("never leads with a space and collapses double spaces", () => {
    expect(applyKey("", { kind: "space" })).toBe("");
    expect(applyKey("lebron", { kind: "space" })).toBe("lebron ");
    expect(applyKey("lebron ", { kind: "space" })).toBe("lebron ");
  });
  it("backspace removes one character and is safe on empty", () => {
    expect(applyKey("abc", { kind: "backspace" })).toBe("ab");
    expect(applyKey("", { kind: "backspace" })).toBe("");
  });
  it("stops at the server term limit but still allows backspace", () => {
    const full = "a".repeat(MAX_QUERY_LENGTH);
    expect(MAX_QUERY_LENGTH).toBe(40);
    expect(applyKey(full, letter("b"))).toBe(full);
    expect(applyKey(full, { kind: "space" })).toBe(full);
    expect(applyKey(full, { kind: "backspace" })).toHaveLength(39);
  });
});

describe("keyboard layout", () => {
  it("is standard QWERTY with 10, 9 and 7 letters", () => {
    expect(LETTER_ROWS.map((row) => row.length)).toEqual([10, 9, 7]);
    expect(LETTER_ROWS.join("")).toBe("qwertyuiopasdfghjklzxcvbnm");
  });
  it("puts Backspace at the right end of the third letter row", () => {
    expect(BACKSPACE_ROW).toBe(2);
    expect(LETTER_ROWS[BACKSPACE_ROW]!.endsWith("m")).toBe(true);
  });
});

describe("keyboard flag", () => {
  it("parses only custom and system", () => {
    expect(parseKeyboardParam("?kb=custom")).toBe("custom");
    expect(parseKeyboardParam("?x=1&kb=system")).toBe("system");
    expect(parseKeyboardParam("?kb=other")).toBeNull();
    expect(parseKeyboardParam("")).toBeNull();
  });
  it("lets the URL win over storage", () => {
    expect(resolveKeyboardMode("?kb=custom", null)).toEqual({ custom: true, persist: "custom" });
    expect(resolveKeyboardMode("?kb=system", "custom")).toEqual({ custom: false, persist: "system" });
    expect(resolveKeyboardMode("", "custom")).toEqual({ custom: true, persist: null });
    expect(resolveKeyboardMode("", null)).toEqual({ custom: false, persist: null });
    expect(resolveKeyboardMode("", "junk")).toEqual({ custom: false, persist: null });
  });
});

describe("keyboard flag storage", () => {
  afterEach(() => { delete (globalThis as { window?: unknown }).window; });
  const makeWindow = (search: string, throws = false, legacy: string | null = null): void => {
    const store = (): Storage => {
      const data = new Map<string, string>();
      const guard = (): void => { if (throws) throw new Error("blocked"); };
      return {
        getItem: (k: string): string | null => { guard(); return data.get(k) ?? null; },
        setItem: (k: string, v: string): void => { guard(); data.set(k, v); },
        removeItem: (k: string): void => { guard(); data.delete(k); },
      } as Storage;
    };
    const localStorage = store();
    if (legacy && !throws) localStorage.setItem(KEYBOARD_STORAGE_KEY, legacy);
    (globalThis as unknown as { window: unknown }).window = { location: { search }, localStorage, sessionStorage: store() };
  };
  it("keeps ?kb=custom for this tab only, never on the device", () => {
    makeWindow("?kb=custom");
    expect(readKeyboardMode()).toBe(true);
    expect(window.sessionStorage.getItem(KEYBOARD_STORAGE_KEY)).toBe("custom");
    expect(window.localStorage.getItem(KEYBOARD_STORAGE_KEY)).toBeNull();
    expect(keyboardSrc()).toEqual({ src: "kb-custom" });
    (window as unknown as { location: { search: string } }).location.search = "";
    expect(readKeyboardMode()).toBe(true);
    persistKeyboardChoice("system");
    expect(readKeyboardMode()).toBe(false);
    expect(keyboardSrc()).toEqual({});
  });
  it("ignores and clears a device-wide flag saved by older builds, so nobody is stranded in the old look", () => {
    makeWindow("", false, "custom");
    expect(readKeyboardMode()).toBe(false);
    expect(window.localStorage.getItem(KEYBOARD_STORAGE_KEY)).toBeNull();
  });
  it("never throws when storage is blocked", () => {
    makeWindow("?kb=custom", true);
    expect(readKeyboardMode()).toBe(true);
    expect(() => persistKeyboardChoice("system")).not.toThrow();
    makeWindow("", true);
    expect(readKeyboardMode()).toBe(false);
  });
});
