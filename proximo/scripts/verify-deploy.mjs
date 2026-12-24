#!/usr/bin/env node
/**
 * Post-deploy verification for Proximo Hoops.
 *
 *   node scripts/verify-deploy.mjs <baseUrl> [--expect-epoch=2026-10-19] [--json] [--expect-fail-closed]
 *
 * Read-only apart from a few small POSTs that never reveal a daily answer. No secrets are read, sent or printed.
 * Exit code 1 when any check FAILs. The check functions below are pure and exported for unit tests.
 */
import { pathToFileURL } from "node:url";

export const USER_AGENT = "ProximoHoopsVerify/1.0";
export const SLOW_MS = 2000;
export const ROUND_TITLES = ["WARM-UP", "EASY", "MEDIUM", "TOUGH", "HARD", "EXPERT", "FINAL BOSS"];
export const ZONES = ["target", "rim", "paint", "midrange", "three", "deep", "far"];
const INFO_KEYS = ["ref", "number", "date", "rounds", "hintCount", "shotClockSeconds", "nextResetIso"];
const ROUND_KEYS = ["index", "title", "band", "base"];
const GUESS_KEYS = ["guessId", "guessName", "rank", "zone", "reasons", "fits", "solved", "ledger"];
/** The Foresight ledger is encrypted; anything that is not one opaque token could hint at later answers. */
const SEALED_TOKEN = /^[A-Za-z0-9_-]{40,400}$/;
const FORBIDDEN_KEYS = /^(answer|answers|ids|playerid|playerids|chain|id|name|guessid|guessname)$/i;

const res = (name, status, detail) => ({ name, status, detail });
const pass = (name, detail) => res(name, "PASS", detail);
const fail = (name, detail) => res(name, "FAIL", detail);
const warn = (name, detail) => res(name, "WARN", detail);

/** Today's date in US Eastern time as YYYY-MM-DD (the game's calendar). */
export function easternDate(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
/** Puzzle number = days since epoch + 1, floored at 0 (0 is the pre-launch preview). */
export function puzzleNumber(todayIso, epochIso) {
  const days = Math.floor((Date.parse(`${todayIso}T00:00:00Z`) - Date.parse(`${epochIso}T00:00:00Z`)) / 86_400_000);
  return Number.isFinite(days) ? Math.max(0, days + 1) : Number.NaN;
}
/** Zone for a rank; mirrors ZONE_RANGE in lib/shared/types.ts. */
export function zoneForRank(rank) {
  if (rank <= 1) return "target";
  if (rank <= 5) return "rim";
  if (rank <= 15) return "paint";
  if (rank <= 40) return "midrange";
  if (rank <= 120) return "three";
  if (rank <= 400) return "deep";
  return "far";
}

const get = (headers, key) => (typeof headers.get === "function" ? headers.get(key) : (headers[key.toLowerCase()] ?? null));

/** Security headers configured in next.config.ts. `local` downgrades the unsafe-eval finding (dev servers need it). */
export function checkSecurityHeaders(headers, label = "headers", local = false) {
  const out = [];
  const csp = get(headers, "content-security-policy");
  if (!csp) out.push(fail(`${label}: Content-Security-Policy`, "missing"));
  else {
    const needed = ["default-src 'self'", "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'", "object-src 'none'", "connect-src 'self'"];
    const missing = needed.filter((part) => !csp.includes(part));
    if (missing.length) out.push(fail(`${label}: Content-Security-Policy`, `missing directive(s): ${missing.join(", ")}`));
    else if (csp.includes("'unsafe-eval'")) out.push((local ? warn : fail)(`${label}: Content-Security-Policy`, "script-src allows 'unsafe-eval' (a dev build, not production)"));
    else out.push(pass(`${label}: Content-Security-Policy`, "all expected directives present"));
  }
  const exact = [["x-content-type-options", "nosniff"], ["referrer-policy", "strict-origin-when-cross-origin"], ["x-frame-options", "DENY"]];
  for (const [key, want] of exact) {
    const got = get(headers, key);
    out.push(got === want ? pass(`${label}: ${key}`, want) : fail(`${label}: ${key}`, got ? `expected "${want}", got "${got}"` : "missing"));
  }
  const perms = get(headers, "permissions-policy");
  const permsOk = perms && ["camera=()", "microphone=()", "geolocation=()"].every((part) => perms.includes(part));
  out.push(permsOk ? pass(`${label}: permissions-policy`, "camera, microphone, geolocation disabled") : fail(`${label}: permissions-policy`, perms ? `unexpected value "${perms}"` : "missing"));
  const powered = get(headers, "x-powered-by");
  out.push(powered ? fail(`${label}: x-powered-by`, `should be absent, got "${powered}"`) : pass(`${label}: x-powered-by`, "absent"));
  return out;
}

export function checkHome(status, contentType, body) {
  if (status !== 200) return [fail("home page", `expected 200, got ${status}`)];
  if (!/text\/html/i.test(contentType ?? "")) return [fail("home page", `expected HTML, got "${contentType}"`)];
  return body.includes("Proximo Hoops") ? [pass("home page", "200 HTML containing 'Proximo Hoops'")] : [fail("home page", "HTML does not contain 'Proximo Hoops'")];
}

/** Names of players appearing verbatim in the text (leak heuristic against the public search index). */
export function findNameLeaks(text, names) {
  return names.filter((name) => name.length >= 5 && text.includes(name));
}
function forbiddenKeyPaths(value, path = "$") {
  if (Array.isArray(value)) return value.flatMap((item, i) => forbiddenKeyPaths(item, `${path}[${i}]`));
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, child]) => (FORBIDDEN_KEYS.test(key) ? [`${path}.${key}`] : forbiddenKeyPaths(child, `${path}.${key}`)));
  }
  return [];
}

/**
 * Shape of GauntletInfo (daily or practice). opts: { mode, expectEpoch, todayCandidates, names, now }.
 * todayCandidates are Eastern dates acceptable as "today" (call before and after the request to tolerate midnight).
 */
export function checkInfoShape(info, opts = {}) {
  const mode = opts.mode ?? "daily";
  const label = mode === "daily" ? "daily info" : "practice info";
  const out = [];
  if (!info || typeof info !== "object") return [fail(label, "response is not a JSON object")];
  const extra = Object.keys(info).filter((key) => !INFO_KEYS.includes(key));
  const missing = INFO_KEYS.filter((key) => !(key in info));
  out.push(extra.length || missing.length ? fail(`${label}: fields`, `unexpected [${extra.join(", ")}] missing [${missing.join(", ")}]`) : pass(`${label}: fields`, "exactly the GauntletInfo fields"));
  const rounds = Array.isArray(info.rounds) ? info.rounds : [];
  const titles = rounds.map((round) => round?.title);
  const titlesOk = rounds.length === 7 && titles.every((title, i) => title === ROUND_TITLES[i]);
  out.push(titlesOk ? pass(`${label}: rounds`, "seven rounds, WARM-UP to FINAL BOSS") : fail(`${label}: rounds`, `expected 7 rounds ${ROUND_TITLES.join(" > ")}, got ${rounds.length}: ${titles.join(", ")}`));
  const badRound = rounds.find((round) => !round || Object.keys(round).some((key) => !ROUND_KEYS.includes(key)));
  if (badRound) out.push(fail(`${label}: round fields`, "a round carries fields beyond index/title/band/base"));
  const leaks = forbiddenKeyPaths({ ...info, ref: undefined });
  out.push(leaks.length ? fail(`${label}: no answer fields`, `suspicious field(s): ${leaks.join(", ")}`) : pass(`${label}: no answer fields`, "no answer/ids/name fields"));
  if (opts.names?.length) {
    const found = findNameLeaks(JSON.stringify({ ...info, ref: undefined }), opts.names);
    out.push(found.length ? fail(`${label}: no player names`, `contains player name(s): ${found.slice(0, 3).join(", ")}`) : pass(`${label}: no player names`, `none of ${opts.names.length} known names appear`));
  }
  const refOk = mode === "daily" ? info.ref?.mode === "daily" && Number.isInteger(info.ref.n) && info.ref.n === info.number : info.ref?.mode === "practice" && typeof info.ref.token === "string" && info.number === null;
  out.push(refOk ? pass(`${label}: ref`, mode === "daily" ? "daily ref matches puzzle number" : "signed practice ref, no puzzle number") : fail(`${label}: ref`, "ref does not match the expected shape"));
  if (mode === "daily") out.push(...checkDailyNumber(info, opts));
  return out;
}

function checkDailyNumber(info, opts) {
  const out = [];
  const todays = opts.todayCandidates ?? [easternDate(opts.now ?? new Date())];
  if (!opts.expectEpoch) {
    out.push(warn("daily info: puzzle number", `number ${info.number} not checked (pass --expect-epoch=YYYY-MM-DD)`));
  } else {
    const expected = todays.map((day) => puzzleNumber(day, opts.expectEpoch));
    out.push(expected.includes(info.number) ? pass("daily info: puzzle number", `#${info.number}${info.number === 0 ? " (pre-launch preview)" : ""} matches epoch ${opts.expectEpoch}`) : fail("daily info: puzzle number", `got ${info.number}, expected ${expected.join(" or ")} for epoch ${opts.expectEpoch}`));
  }
  out.push(todays.includes(info.date) ? pass("daily info: date", `${info.date} is today in Eastern time`) : fail("daily info: date", `got ${info.date}, expected ${todays.join(" or ")}`));
  const reset = Date.parse(info.nextResetIso ?? "");
  const ahead = reset - (opts.now ?? new Date()).getTime();
  out.push(ahead > 0 && ahead <= 26 * 3_600_000 ? pass("daily info: next reset", `${info.nextResetIso} (${(ahead / 3_600_000).toFixed(1)}h away)`) : fail("daily info: next reset", `nextResetIso "${info.nextResetIso}" is not within the next 26 hours`));
  return out;
}

/** A guess result for a player who is not the answer: rank and zone only, no answer card. */
export function checkGuessShape(result, guessId) {
  const name = "guess round-trip";
  if (!result || typeof result !== "object") return [fail(name, "response is not a JSON object")];
  if ("answer" in result) return [fail(name, "response contains an 'answer' field for a non-solving guess")];
  const extra = Object.keys(result).filter((key) => !GUESS_KEYS.includes(key));
  if (extra.length) return [fail(name, `unexpected field(s): ${extra.join(", ")}`)];
  if ("ledger" in result && !(typeof result.ledger === "string" && SEALED_TOKEN.test(result.ledger))) return [fail(name, "ledger is not a sealed token")];
  if (result.guessId !== guessId) return [fail(name, `guessId mismatch (${result.guessId})`)];
  if (result.solved !== false) return [warn(name, "this guess happened to solve the round")];
  if (!Number.isInteger(result.rank) || result.rank < 2) return [fail(name, `rank ${result.rank} is not an integer of at least 2`)];
  if (!ZONES.includes(result.zone) || result.zone !== zoneForRank(result.rank)) return [fail(name, `zone "${result.zone}" does not match rank ${result.rank}`)];
  const reasonsOk = Array.isArray(result.reasons) && result.reasons.every((item) => typeof item?.kind === "string" && typeof item?.text === "string");
  return reasonsOk ? [pass(name, `rank ${result.rank}, zone ${result.zone}, no answer field`)] : [fail(name, "reasons is not a list of {kind, text}")];
}

/** A request that should be refused calmly: 4xx, never 5xx, never an answer. */
export function checkRefusal(label, status, bodyText) {
  if (status >= 500) return fail(label, `server error ${status}`);
  if (status === 200) return fail(label, "request without a valid ref was accepted (200)");
  if (status < 400) return fail(label, `unexpected status ${status}`);
  if (/"answer"|"text"|"label"/.test(bodyText)) return fail(label, `${status} but body looks like it carries answer or hint content`);
  return pass(label, `refused with ${status}`);
}

export function checkRateLimitProbe(statuses) {
  const name = "rate-limit probe";
  const list = statuses.join(", ");
  if (statuses.some((code) => code >= 500)) return fail(name, `server error among [${list}]`);
  if (statuses.includes(429)) return warn(name, `429 within ${statuses.length} requests [${list}]; the limiter may be shared with other traffic`);
  return pass(name, `${statuses.length} quick requests all fine [${list}] (limit headers are not sent; the app returns 429 with Retry-After)`);
}

export function checkNotFound(status, bodyText, headers) {
  const out = [];
  if (status !== 404) out.push(fail("404 page", `expected 404, got ${status}`));
  else if (/node_modules|\bat\s+\S+\s+\(|stack/i.test(bodyText)) out.push(fail("404 page", "body appears to include a stack trace"));
  else out.push(pass("404 page", "404 with no internals"));
  out.push(...checkSecurityHeaders(headers, "404 page", true).filter((item) => item.status === "FAIL"));
  return out;
}

export function checkRobots(status, contentType, bodyText) {
  if (status === 404) return warn("robots.txt", "404 (none published); crawlers will treat everything as allowed");
  if (status !== 200) return fail("robots.txt", `unexpected status ${status}`);
  if (/text\/html/i.test(contentType ?? "") || /<html/i.test(bodyText)) return fail("robots.txt", "200 but the body is HTML");
  return /user-agent/i.test(bodyText) ? pass("robots.txt", "200 plain text with a User-agent rule") : warn("robots.txt", "200 but no User-agent line");
}

/** With no PROXIMO_SECRET in production the app must refuse to serve puzzles (HTTP 500, no detail). */
export function checkFailClosed(status, bodyText) {
  if (status !== 500) return fail("fails closed", `expected 500 without PROXIMO_SECRET, got ${status}`);
  if (/PROXIMO_SECRET|stack|node_modules/i.test(bodyText)) return fail("fails closed", "500 but the body leaks internals");
  return pass("fails closed", "500 server-error, no internals (expected: secret not configured)");
}

export function checkTiming(timings, limit = SLOW_MS) {
  const slow = timings.filter((item) => item.ms > limit);
  return slow.length ? slow.map((item) => warn("response time", `${item.label} took ${item.ms} ms (> ${limit} ms)`)) : [pass("response time", `all ${timings.length} calls under ${limit} ms`)];
}

export const exitCodeFor = (results) => (results.some((item) => item.status === "FAIL") ? 1 : 0);
export function parseArgs(argv) {
  const opts = { baseUrl: null, expectEpoch: null, json: false, expectFailClosed: false };
  for (const arg of argv) {
    if (arg === "--json") opts.json = true;
    else if (arg === "--expect-fail-closed") opts.expectFailClosed = true;
    else if (arg.startsWith("--expect-epoch=")) opts.expectEpoch = arg.slice("--expect-epoch=".length);
    else if (!arg.startsWith("--") && !opts.baseUrl) opts.baseUrl = arg.replace(/\/+$/, "");
  }
  return opts;
}
export const isLocalUrl = (url) => /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(:|\/|$)/i.test(url);

function makeClient(baseUrl, timings) {
  return async function call(label, pathname, init = {}) {
    const started = Date.now();
    try {
      const response = await fetch(baseUrl + pathname, { ...init, headers: { "User-Agent": USER_AGENT, ...(init.body ? { "Content-Type": "application/json" } : {}) }, signal: AbortSignal.timeout(15_000), redirect: "manual" });
      const text = await response.text();
      timings.push({ label, ms: Date.now() - started });
      return { status: response.status, headers: response.headers, text };
    } catch (error) {
      timings.push({ label, ms: Date.now() - started });
      return { status: 0, headers: new Headers(), text: "", error: error instanceof Error ? error.message : String(error) };
    }
  };
}
const post = (body) => ({ method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) });
const parseJson = (text) => { try { return JSON.parse(text); } catch { return null; } };

export async function runChecks(opts) {
  const timings = [];
  const call = makeClient(opts.baseUrl, timings);
  const local = isLocalUrl(opts.baseUrl);
  const results = [];
  const home = await call("GET /", "/");
  if (home.status === 0) return [fail("reach server", `${opts.baseUrl} unreachable: ${home.error}`)];
  results.push(...checkHome(home.status, home.headers.get("content-type"), home.text), ...checkSecurityHeaders(home.headers, "home", local));

  const before = easternDate();
  const dailyRes = await call("GET /api/gauntlet", "/api/gauntlet");
  if (opts.expectFailClosed) {
    const practiceRes = await call("POST /api/gauntlet/practice", "/api/gauntlet/practice", post({}));
    results.push(checkFailClosed(dailyRes.status, dailyRes.text), checkFailClosed(practiceRes.status, practiceRes.text), ...checkTiming(timings));
    return results;
  }
  const info = parseJson(dailyRes.text);
  if (dailyRes.status !== 200 || !info) {
    const hint = dailyRes.status === 500 ? " (is PROXIMO_SECRET set for this environment?)" : "";
    results.push(fail("daily info", `expected 200 JSON, got ${dailyRes.status}${hint}`));
    results.push(...checkTiming(timings));
    return results;
  }
  const indexRes = await call("GET search index", "/data/search-index.json");
  const items = parseJson(indexRes.text)?.items ?? [];
  const names = items.map((item) => item.n).filter((item) => typeof item === "string");
  results.push(...checkInfoShape(info, { mode: "daily", expectEpoch: opts.expectEpoch, todayCandidates: [before, easternDate()], names }));

  const candidates = items.slice(0, 4).map((item) => item.id);
  if (!candidates.length) results.push(fail("guess round-trip", "no player ids available from /data/search-index.json"));
  for (const id of candidates) {
    const guessRes = await call("POST /api/guess", "/api/guess", post({ ref: info.ref, round: 1, guessId: id }));
    const outcome = guessRes.status === 200 ? checkGuessShape(parseJson(guessRes.text), id) : [fail("guess round-trip", `expected 200, got ${guessRes.status}`)];
    if (outcome[0].status === "WARN" && id !== candidates.at(-1)) continue;
    results.push(...outcome);
    break;
  }

  const futureRef = { mode: "daily", n: 99999 };
  const junkRef = { mode: "practice", token: "not-a-real-token-0123456789" };
  for (const [route, extra] of [["reveal", {}], ["hint", { level: 1 }]]) {
    for (const [refLabel, ref] of [["future puzzle", futureRef], ["garbage token", junkRef]]) {
      const r = await call(`POST /api/${route}`, `/api/${route}`, post({ ref, round: 1, ...extra }));
      results.push(checkRefusal(`${route} with ${refLabel}`, r.status, r.text));
    }
  }
  const malformed = await call("POST /api/reveal (malformed)", "/api/reveal", post("{not json"));
  results.push(checkRefusal("reveal with malformed body", malformed.status, malformed.text));

  const statuses = [];
  for (let i = 0; i < 5; i += 1) statuses.push((await call("GET /api/gauntlet (probe)", "/api/gauntlet")).status);
  results.push(checkRateLimitProbe(statuses));

  const practiceRes = await call("POST /api/gauntlet/practice", "/api/gauntlet/practice", post({}));
  const practice = parseJson(practiceRes.text);
  if (practiceRes.status !== 200 || !practice) results.push(fail("practice info", `expected 200 JSON, got ${practiceRes.status}`));
  else {
    results.push(...checkInfoShape(practice, { mode: "practice", names }));
    const token = String(practice.ref?.token ?? "");
    const mid = Math.floor(token.length / 2);
    const tampered = `${token.slice(0, mid)}${token[mid] === "A" ? "B" : "A"}${token.slice(mid + 1)}`;
    const t = await call("POST /api/guess (tampered)", "/api/guess", post({ ref: { mode: "practice", token: tampered }, round: 1, guessId: candidates[0] ?? "x" }));
    results.push(checkRefusal("tampered practice token", t.status, t.text));
  }

  const robots = await call("GET /robots.txt", "/robots.txt");
  results.push(checkRobots(robots.status, robots.headers.get("content-type"), robots.text));
  const missing = await call("GET missing page", "/proximo-verify-missing-page");
  results.push(...checkNotFound(missing.status, missing.text, missing.headers));
  results.push(...checkTiming(timings));
  return results;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.baseUrl || !/^https?:\/\//i.test(opts.baseUrl)) {
    process.stderr.write("Usage: node scripts/verify-deploy.mjs <baseUrl> [--expect-epoch=YYYY-MM-DD] [--json] [--expect-fail-closed]\n");
    process.exit(2);
  }
  if (opts.expectEpoch && !/^\d{4}-\d{2}-\d{2}$/.test(opts.expectEpoch)) {
    process.stderr.write("--expect-epoch must look like 2026-10-19\n");
    process.exit(2);
  }
  const results = await runChecks(opts);
  const code = exitCodeFor(results);
  const counts = { PASS: 0, WARN: 0, FAIL: 0 };
  for (const item of results) counts[item.status] += 1;
  if (opts.json) process.stdout.write(`${JSON.stringify({ baseUrl: opts.baseUrl, ok: code === 0, counts, results }, null, 2)}\n`);
  else {
    for (const item of results) process.stdout.write(`${item.status.padEnd(4)}  ${item.name} - ${item.detail}\n`);
    process.stdout.write(`\n${counts.PASS} passed, ${counts.WARN} warnings, ${counts.FAIL} failed. ${code === 0 ? "Good to go." : "Do not launch until the FAIL lines are resolved."}\n`);
  }
  process.exit(code);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
