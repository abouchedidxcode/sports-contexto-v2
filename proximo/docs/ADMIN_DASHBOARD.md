# Admin dashboard

A private, server-rendered page at `/admin` for the owner. It is not linked from the game, is disallowed in `robots.txt`, is `noindex`, and is not in the sitemap.

## What it shows
- **Analytics** (7, 14 or 30 days via `?range=`): per-day starts, completions, completion rate and shares with sparkline bars; the daily-mode round funnel (reached, cleared, passed, clear rate, share still playing); average guesses to clear and hint use per round; the score distribution mapped onto the grade ladder in `engine/scoring.ts` (score buckets are 250 points wide, so a bucket straddling a grade threshold counts toward the lower grade); top search misses for this and last month (likely missing aliases); `src` campaign tags when present.
- **Health**: today's puzzle number and Eastern date, epoch, bands/answer-pool/pack versions, player and answer-pool counts, profile coverage (body, draft, averages), store connectivity (a PING), which env vars are set (never their values), the build commit, and links to the GitHub Actions workflows (schedule health, data freshness, SEO audit, CI). It deliberately does not replay chains at request time.
- **Roadmap and ideas**: four columns (Now, Next, Later, Parking lot) read from `data/admin/roadmap.json`. Edit that file and deploy to change it.

## Environment variables
| Variable | Purpose |
|---|---|
| `ADMIN_TOKEN` | Enables `/admin`. Unset means `/admin`, `/api/admin/login` and `/api/admin/logout` return 404. |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Redis REST connection (Upstash integration names). |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Accepted as an alternative (Vercel KV naming). The Upstash names win when both exist. |

Without the store variables the game runs normally, events still go to the stdout log, and the Analytics panel shows a "Not connected" notice.

## Adding the store in Vercel
1. Vercel project, Storage (or Marketplace), add the **Upstash Redis** integration and create a database; connect it to the project for Production.
2. Confirm the env vars above appear under Settings, Environment Variables.
3. Add `ADMIN_TOKEN` (a long random string) for Production.
4. Redeploy, open `/admin`, sign in with the token. The Health panel shows the store as connected.

## Sign-in
The token is compared in constant time (hashes via `crypto.timingSafeEqual`), login is limited to about 10 attempts per minute per instance and address, and a successful login sets an `httpOnly`, `SameSite=Strict`, `Secure` (production) cookie scoped to `/admin`. The cookie holds an expiry and an HMAC of a fixed label keyed by `ADMIN_TOKEN`, valid for 7 days. Rotating `ADMIN_TOKEN` signs everyone out.

## Privacy
- Aggregate counters only: no identifiers, cookies, IPs or per-player records are added to events or stored.
- Search-miss terms are limited by the event schema to letters, spaces, dots, apostrophes and hyphens, at most 40 characters; they are lowercased, kept only as a count in a monthly set capped at 500 terms, and expire after 90 days.
- Daily hashes expire after about 400 days.
- Recording is best effort: every store call has an 800 ms timeout, never throws, and runs after the response where the platform supports it (`after()` from `next/server`).
