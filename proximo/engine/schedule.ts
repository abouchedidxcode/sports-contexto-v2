import crypto from "node:crypto";

export type AnswerTier = 1 | 2 | 3;

/**
 * Puzzle #1. Must be a Monday so weekday math is simply (n - 1) % 7.
 * The owner picks the real launch Monday via the PROXIMO_EPOCH environment variable. Before it, visitors preview puzzle #1.
 */
export const DEFAULT_EPOCH = "2026-10-19";
const epoch = (): string => process.env["PROXIMO_EPOCH"] ?? DEFAULT_EPOCH;
/** Mon-Wed Standard, Thu-Fri Advanced, Sat Expert, Sun Standard. */
export const WEEK_TIERS: AnswerTier[] = [1, 1, 1, 2, 2, 3, 1];

export const dayNumber = (isoDate: string): number => Math.floor((Date.parse(`${isoDate}T00:00:00Z`) - Date.parse(`${epoch()}T00:00:00Z`)) / 86_400_000) + 1;

/** Today's calendar date in America/New_York (the NBA's home clock). */
export function etDate(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  return parts; // en-CA yields YYYY-MM-DD
}

export const isoForNumber = (n: number): string => new Date(Date.parse(`${epoch()}T00:00:00Z`) + (n - 1) * 86_400_000).toISOString().slice(0, 10);

export function tierForNumber(n: number): AnswerTier {
  return WEEK_TIERS[(((n - 1) % 7) + 7) % 7] as AnswerTier;
}

/** How many earlier puzzles had the same tier (closed form, so no loop over history). */
export function ordinalInTier(n: number): number {
  const tier = tierForNumber(n);
  const perWeek = WEEK_TIERS.filter((t) => t === tier).length;
  const week = Math.floor((n - 1) / 7);
  const dayInWeek = (n - 1) % 7;
  const before = WEEK_TIERS.slice(0, dayInWeek).filter((t) => t === tier).length;
  return week * perWeek + before;
}

function seededShuffle<T>(items: readonly T[], seed: string): T[] {
  const out = [...items];
  let counter = 0;
  const rand = (): number => {
    const h = crypto.createHmac("sha256", seed).update(String(counter++)).digest();
    return h.readUInt32BE(0) / 0x1_0000_0000;
  };
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

export interface AnswerPools { version: string; tiers: Record<"1" | "2" | "3", string[]> }

/** One full pass through the pool. The first third of a cycle never repeats anyone from the last third of the previous one. */
function cycleOrder(pool: string[], seedBase: string, cycle: number): string[] {
  const order = seededShuffle(pool, `${seedBase}:${cycle}`);
  if (cycle === 0) return order;
  const guard = Math.max(1, Math.floor(pool.length / 3));
  const recent = new Set(cycleOrder(pool, seedBase, cycle - 1).slice(-guard));
  for (let i = 0; i < guard && i < order.length; i++) {
    if (!recent.has(order[i] as string)) continue;
    for (let j = guard; j < order.length; j++) {
      if (!recent.has(order[j] as string)) { [order[i], order[j]] = [order[j] as string, order[i] as string]; break; }
    }
  }
  return order;
}

export function answerForNumber(n: number, pools: AnswerPools, secret: string): string {
  const tier = tierForNumber(n);
  const pool = [...pools.tiers[String(tier) as "1" | "2" | "3"]].sort();
  const k = ordinalInTier(n);
  const cycle = Math.floor(k / pool.length);
  return cycleOrder(pool, `${secret}:${pools.version}:${tier}`, cycle)[k % pool.length] as string;
}

// ---- stateless practice tokens: AES-256-GCM, opaque and tamper-proof ----
const keyFor = (secret: string): Buffer => crypto.createHash("sha256").update(`proximo-token:${secret}`).digest();
export const TOKEN_TTL_MS = 24 * 3_600_000;

export function signRef(payload: Record<string, string | number>, secret: string, now = Date.now(), ttlMs = TOKEN_TTL_MS): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", keyFor(secret), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify({ ...payload, exp: now + ttlMs }), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

export function verifyRef(token: string, secret: string, now = Date.now()): Record<string, string | number> | null {
  try {
    const raw = Buffer.from(token, "base64url");
    if (raw.length < 29) return null;
    const decipher = crypto.createDecipheriv("aes-256-gcm", keyFor(secret), raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    const claims = JSON.parse(Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8")) as Record<string, string | number>;
    return typeof claims["exp"] === "number" && claims["exp"] > now ? claims : null;
  } catch {
    return null;
  }
}

/** Pre-launch preview answer: changes daily, never touches the real schedule. */
export function previewAnswer(isoDate: string, pools: AnswerPools, secret: string): string {
  const pool = [...pools.tiers["1"]].sort();
  const h = crypto.createHmac("sha256", secret).update(`preview:${isoDate}`).digest();
  return pool[h.readUInt32BE(0) % pool.length] as string;
}

export const isPreLaunch = (isoDate: string): boolean => dayNumber(isoDate) < 1;

/** UTC instant when puzzle `n` ends: the next midnight in America/New_York (handles DST). */
export function endOfPuzzleIso(n: number): string {
  const next = isoForNumber(n + 1);
  for (const hour of [4, 5]) {
    const t = Date.parse(`${next}T0${hour}:00:00Z`);
    if (etDate(new Date(t)) === next && etDate(new Date(t - 1)) !== next) return new Date(t).toISOString();
  }
  return new Date(Date.parse(`${next}T05:00:00Z`)).toISOString();
}
