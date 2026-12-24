const REPEATS = 3;
const counted = new Map<string, number>();

/** Hands trouble to the browser's error reporting and carries on. The same trouble is reported a few times, then only counted. */
export function report(error: unknown, where: string): void {
  const failure = error instanceof Error ? error : new Error(String(error));
  const name = `[collage] ${where}: ${failure.message}`;
  const times = (counted.get(name) ?? 0) + 1;
  counted.set(name, times);
  if (times > REPEATS) return;
  const told = new Error(name, { cause: error });
  if (failure.stack) told.stack = failure.stack;
  if (typeof globalThis.reportError === "function") globalThis.reportError(told);
}

/** How often each kind of trouble happened, for tests and captures. */
export const troubles = (): Record<string, number> => Object.fromEntries(counted);
