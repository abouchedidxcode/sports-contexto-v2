/**
 * Tiny dependency-free client for the Upstash Redis REST API (works with any Redis-compatible REST endpoint).
 * Never throws and never touches the network when the store is not configured, so the game works without it.
 */
export type Arg = string | number;
export type Command = Arg[];

interface StoreConfig { url: string; token: string }

const TIMEOUT_MS = 800;

/** Reads the connection from env. Both the Upstash and the Vercel KV integration names are supported. */
export function storeConfig(env: Record<string, string | undefined> = process.env): StoreConfig | null {
  const url = env["UPSTASH_REDIS_REST_URL"] || env["KV_REST_API_URL"];
  const token = env["UPSTASH_REDIS_REST_TOKEN"] || env["KV_REST_API_TOKEN"];
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ""), token };
}

export const storeConfigured = (): boolean => storeConfig() !== null;

async function call(path: string, body: unknown): Promise<unknown> {
  const config = storeConfig();
  if (!config) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${config.url}${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${config.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: controller.signal,
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Runs one command. Returns the Redis result, or null when unconfigured, slow or erroring. */
export async function command(args: Command): Promise<unknown> {
  const data = (await call("", args)) as { result?: unknown; error?: unknown } | null;
  if (!data || data.error !== undefined) return null;
  return data.result ?? null;
}

/** Runs several commands in one round trip. Returns one result per command (null where one errored), or null overall. */
export async function pipeline(commands: Command[]): Promise<unknown[] | null> {
  if (commands.length === 0 || !storeConfigured()) return null;
  const data = (await call("/pipeline", commands)) as { result?: unknown; error?: unknown }[] | null;
  if (!Array.isArray(data)) return null;
  return data.map((item) => (item && item.error === undefined ? (item.result ?? null) : null));
}
