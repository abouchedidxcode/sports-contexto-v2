import { describe, expect, it } from "vitest";
import { SESSION_SECONDS, makeSession, tokenMatches, verifySession } from "@/lib/server/adminAuth";

const NOW = Date.parse("2026-11-20T12:00:00Z");

describe("admin token", () => {
  it("matches only the exact token", () => {
    expect(tokenMatches("right-token", "right-token")).toBe(true);
    expect(tokenMatches("right-token ", "right-token")).toBe(false);
    expect(tokenMatches("", "right-token")).toBe(false);
  });
});

describe("admin session", () => {
  it("verifies a fresh session", () => expect(verifySession(makeSession("tok", NOW), "tok", NOW + 1000)).toBe(true));
  it("rejects a different token, tampering and garbage", () => {
    const session = makeSession("tok", NOW);
    expect(verifySession(session, "other", NOW)).toBe(false);
    const [expiry, signature] = session.split(".") as [string, string];
    expect(verifySession(`${Number(expiry) + 999}.${signature}`, "tok", NOW)).toBe(false);
    expect(verifySession(`${expiry}.${signature.slice(0, -2)}xx`, "tok", NOW)).toBe(false);
    expect(verifySession("garbage", "tok", NOW)).toBe(false);
    expect(verifySession(undefined, "tok", NOW)).toBe(false);
    expect(verifySession(`${session}.extra`, "tok", NOW)).toBe(false);
  });
  it("expires after seven days", () => {
    const session = makeSession("tok", NOW);
    expect(verifySession(session, "tok", NOW + (SESSION_SECONDS - 5) * 1000)).toBe(true);
    expect(verifySession(session, "tok", NOW + (SESSION_SECONDS + 5) * 1000)).toBe(false);
  });
});
