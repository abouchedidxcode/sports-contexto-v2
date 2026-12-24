export const HAPTICS_KEY = "proximo:v5:haptics";

/** "off" turns haptics off, "on" turns them on, anything else (including nothing stored) leaves the default, which is on. */
export function parseHaptics(raw: string | null): boolean {
  return raw !== "off";
}

let cached: boolean | null = null;
const listeners = new Set<() => void>();

/** Whether keyboard haptics are on. Read once from storage (try/catch) and kept in memory. */
export function hapticsEnabled(): boolean {
  if (cached === null) {
    try { cached = parseHaptics(window.localStorage.getItem(HAPTICS_KEY)); } catch { cached = true; }
  }
  return cached;
}

export function setHapticsEnabled(on: boolean): void {
  cached = on;
  try { window.localStorage.setItem(HAPTICS_KEY, on ? "on" : "off"); } catch { /* storage unavailable: the choice lasts for this visit only */ }
  listeners.forEach((notify) => notify());
}

export const subscribeHaptics = (notify: () => void): (() => void) => { listeners.add(notify); return () => { listeners.delete(notify); }; };

/** Test hook: forgets the in-memory value and the iOS switch element so each test starts clean. */
export function resetHapticsForTests(): void {
  cached = null;
  iosLabel = null;
}

let iosLabel: HTMLLabelElement | null = null;

/**
 * iOS Safari has no navigator.vibrate. Since iOS 17.4 a native switch control (<input type="checkbox" switch>) plays a light haptic tick when
 * it is toggled, including from a script-initiated label click, as long as it happens inside a user gesture. This is a known workaround and
 * strictly best-effort: it needs a physical iPhone to verify, is silent where unsupported, and is never relied on for anything.
 */
function iosTick(): void {
  const supportsSwitch = typeof CSS !== "undefined" && typeof CSS.supports === "function" && CSS.supports("appearance", "switch");
  if (!supportsSwitch) return;
  if (!iosLabel || !iosLabel.isConnected) {
    const id = "proximo-haptic-switch";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.setAttribute("switch", "");
    input.id = id;
    input.tabIndex = -1;
    input.setAttribute("aria-hidden", "true");
    const label = document.createElement("label");
    label.htmlFor = id;
    label.setAttribute("aria-hidden", "true");
    for (const el of [input, label]) el.style.cssText = "position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none";
    document.body.append(input, label);
    iosLabel = label;
  }
  iosLabel.click();
}

/**
 * One short tick for a key press. Call from pointerdown (inside the gesture). Android and desktop Chrome use navigator.vibrate; iOS uses the
 * switch trick above. A `light` tick (hold-to-repeat) is shorter on Android and skipped on iOS, where every tick would feel like a buzz.
 */
export function keyHaptic(light = false): void {
  if (typeof window === "undefined" || !hapticsEnabled()) return;
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") { navigator.vibrate(light ? 4 : 8); return; }
    if (!light) iosTick();
  } catch { /* haptics are a nicety; never let them break typing */ }
}
