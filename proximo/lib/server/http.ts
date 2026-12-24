import { NextResponse } from "next/server";
import { z } from "zod";

export const refSchema = z.union([
  z.object({ mode: z.literal("daily"), n: z.number().int().min(0).max(100000) }),
  z.object({ mode: z.literal("practice"), token: z.string().min(20).max(600) }),
]);
export const roundSchema = z.number().int().min(1).max(7);
/** Sealed progress proof returned by the server when a round ends. Rounds after the first require it. */
export const proofSchema = z.string().min(20).max(600).optional();
/** Sealed Foresight ledger (D50), echoed back from the previous guess. */
export const ledgerSchema = z.string().min(20).max(400).optional();

const MAX_BODY_BYTES = 4096;
/** Test-only knob (end-to-end suites share one address). Values below 1 are ignored, so it can only loosen limits. */
const rateScale = (): number => Math.max(1, Number(process.env["PROXIMO_RATE_LIMIT_SCALE"] ?? 1) || 1);
const buckets = new Map<string, { n: number; reset: number }>();

/**
 * Client address from the platform-set header (Vercel overwrites x-vercel-forwarded-for / x-real-ip, so clients cannot spoof them).
 * Off-platform, x-forwarded-for is client-controlled; the limiter then only slows casual scraping.
 */
export function clientKey(req: Request): string {
  const h = req.headers;
  return (h.get("x-vercel-forwarded-for") ?? h.get("x-real-ip") ?? h.get("x-forwarded-for") ?? "local").split(",")[0]?.trim() || "local";
}

/** Best-effort per-instance limiter with LRU eviction (instances do not share memory). */
export function limited(req: Request, perMinute = 120, scope = "all"): boolean {
  const key = `${scope}:${clientKey(req)}`;
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.delete(key);
    buckets.set(key, { n: 1, reset: now + 60_000 });
    if (buckets.size > 5000) buckets.delete(buckets.keys().next().value as string);
    return false;
  }
  b.n += 1;
  return b.n > perMinute * rateScale();
}

export const json = (body: unknown, status = 200): NextResponse =>
  NextResponse.json(body, { status, headers: { "Cache-Control": "no-store", ...(status === 429 ? { "Retry-After": "30" } : {}) } });

export async function parse<T extends z.ZodTypeAny>(req: Request, schema: T): Promise<z.infer<T> | null> {
  try {
    const declared = Number(req.headers.get("content-length") ?? 0);
    if (declared > MAX_BODY_BYTES) return null;
    const text = await req.text();
    if (text.length > MAX_BODY_BYTES) return null;
    const parsed = schema.safeParse(JSON.parse(text));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Wraps a handler: unexpected failures become a calm 500 without internals. */
export function safe(handler: (req: Request) => Promise<Response> | Response): (req: Request) => Promise<Response> {
  return async (req) => {
    try {
      return await handler(req);
    } catch (err) {
      process.stderr.write(`${JSON.stringify({ evt: "proximo-error", message: err instanceof Error ? err.message : "unknown" })}\n`);
      return json({ error: "server-error" }, 500);
    }
  };
}
