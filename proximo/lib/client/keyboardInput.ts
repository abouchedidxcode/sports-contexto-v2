export const MAX_QUERY_LENGTH = 40;

export type KeyPress = { kind: "char"; char: string } | { kind: "space" } | { kind: "backspace" };

/** Pure reducer for the on-screen keys: letters append, space never leads or doubles, backspace trims one character. */
export function applyKey(value: string, key: KeyPress): string {
  if (key.kind === "backspace") return value.slice(0, -1);
  if (value.length >= MAX_QUERY_LENGTH) return value;
  if (key.kind === "space") return value.length === 0 || value.endsWith(" ") ? value : `${value} `;
  return `${value}${key.char}`;
}

/** Standard QWERTY letter rows. The third row also carries Backspace at its right end, as on iOS and Android. */
export const LETTER_ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"] as const;
export const BACKSPACE_ROW: number = LETTER_ROWS.length - 1;
