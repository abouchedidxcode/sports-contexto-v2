import crypto from "node:crypto";
import { cookies } from "next/headers";

export const ADMIN_COOKIE = "px_admin";
export const SESSION_SECONDS = 7 * 86_400;
const LABEL = "proximo-admin-session";

/** The configured admin token, or null. When null the admin surface does not exist (404). */
export const adminToken = (env: Record<string, string | undefined> = process.env): string | null => env["ADMIN_TOKEN"] || null;

const sha = (value: string): Buffer => crypto.createHash("sha256").update(value).digest();
const mac = (token: string, expiry: number): string => crypto.createHmac("sha256", token).update(`${LABEL}:${expiry}`).digest("base64url");

/** Constant-time comparison of a submitted token against the configured one (compares fixed-length hashes). */
export const tokenMatches = (submitted: string, token: string): boolean => crypto.timingSafeEqual(sha(submitted), sha(token));

/** Session cookie value: `<expiry unix seconds>.<HMAC of a fixed label and the expiry, keyed by ADMIN_TOKEN>`. */
export function makeSession(token: string, nowMs: number = Date.now()): string {
  const expiry = Math.floor(nowMs / 1000) + SESSION_SECONDS;
  return `${expiry}.${mac(token, expiry)}`;
}

export function verifySession(value: string | undefined, token: string, nowMs: number = Date.now()): boolean {
  if (!value) return false;
  const [expiryText, signature, extra] = value.split(".");
  const expiry = Number(expiryText);
  if (extra !== undefined || !signature || !Number.isInteger(expiry) || expiry * 1000 < nowMs) return false;
  const expected = Buffer.from(mac(token, expiry));
  const given = Buffer.from(signature);
  return expected.length === given.length && crypto.timingSafeEqual(expected, given);
}

export function sessionCookie(value: string, maxAge: number = SESSION_SECONDS): string {
  const secure = process.env["NODE_ENV"] === "production" ? "; Secure" : "";
  return `${ADMIN_COOKIE}=${value}; Path=/admin; Max-Age=${maxAge}; HttpOnly; SameSite=Strict${secure}`;
}

/** True when ADMIN_TOKEN is set and the request carries a valid, unexpired session cookie. */
export async function isAdmin(): Promise<boolean> {
  const token = adminToken();
  if (!token) return false;
  return verifySession((await cookies()).get(ADMIN_COOKIE)?.value, token);
}
