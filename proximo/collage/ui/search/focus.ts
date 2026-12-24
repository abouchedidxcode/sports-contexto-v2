import type { TouchEvent } from "react";

const isApple = (): boolean => /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

/**
 * iPhones push the whole page up when a field near the bottom gets the cursor. The field is moved to the top of the window for the one
 * moment Safari looks at it, so there is nothing to push, and the page itself makes room for the keyboard.
 */
export function focusQuietly(event: TouchEvent<HTMLInputElement>): void {
  const field = event.currentTarget;
  if (!isApple() || document.activeElement === field) return;
  event.preventDefault();
  const before = field.style.transform;
  field.style.transform = "translateY(-2000px)";
  field.focus({ preventScroll: true });
  requestAnimationFrame(() => { field.style.transform = before; });
}
