export const KEYBOARD_STORAGE_KEY = "proximo:v5:kb";

export type KeyboardChoice = "custom" | "system";

/** Reads the ?kb= query value; anything other than custom or system is ignored. */
export function parseKeyboardParam(search: string): KeyboardChoice | null {
  const value = new URLSearchParams(search).get("kb");
  return value === "custom" || value === "system" ? value : null;
}

/** The URL wins over storage. Returns whether the custom keyboard is active and what (if anything) to persist. */
export function resolveKeyboardMode(search: string, stored: string | null): { custom: boolean; persist: KeyboardChoice | null } {
  const fromUrl = parseKeyboardParam(search);
  if (fromUrl) return { custom: fromUrl === "custom", persist: fromUrl };
  return { custom: stored === "custom", persist: null };
}

/**
 * The on-screen keyboard is a test mode reached only through a ?kb=custom link, so it lasts for that tab (sessionStorage) and
 * never sticks to a device. Older builds saved it in localStorage, which stranded phones in the pre-v3 look; that key is cleared.
 */
function clearLegacy(): void {
  try { window.localStorage.removeItem(KEYBOARD_STORAGE_KEY); } catch { /* storage unavailable */ }
}

function readStored(): string | null {
  clearLegacy();
  try { return window.sessionStorage.getItem(KEYBOARD_STORAGE_KEY); } catch { return null; }
}

/** Saves the choice for this tab. "system" removes the key so the default state leaves no trace. */
export function persistKeyboardChoice(choice: KeyboardChoice): void {
  clearLegacy();
  try {
    if (choice === "custom") window.sessionStorage.setItem(KEYBOARD_STORAGE_KEY, "custom");
    else window.sessionStorage.removeItem(KEYBOARD_STORAGE_KEY);
  } catch {
    /* storage unavailable: the choice just will not persist */
  }
}

/** Resolves the flag from the current URL and storage, persisting an explicit ?kb= choice. */
export function readKeyboardMode(): boolean {
  if (typeof window === "undefined") return false;
  const { custom, persist } = resolveKeyboardMode(window.location.search, readStored());
  if (persist) persistKeyboardChoice(persist);
  return custom;
}

/** Analytics tag for the custom keyboard, or an empty object when it is off. */
export function keyboardSrc(): { src?: string } {
  return readKeyboardMode() ? { src: "kb-custom" } : {};
}

/**
 * Runs before the first paint on the game page so the compact shell is in place from the start (no flash of the full layout).
 * Same rule as resolveKeyboardMode: ?kb=custom or a "custom" saved for this tab turns it on, ?kb=system turns it off. It also clears
 * the old device-wide key. Storage failures are ignored.
 */
export const KEYBOARD_BOOT_SCRIPT = `try{try{localStorage.removeItem("${KEYBOARD_STORAGE_KEY}")}catch(e){}if(location.pathname==="/"){var q=new URLSearchParams(location.search).get("kb");var v=null;try{v=sessionStorage.getItem("${KEYBOARD_STORAGE_KEY}")}catch(e){}if(q==="custom"||(q!=="system"&&v==="custom"))document.documentElement.dataset.kbd="custom"}}catch(e){}`;
