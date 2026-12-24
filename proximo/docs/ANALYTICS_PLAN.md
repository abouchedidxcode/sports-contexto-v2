# Measurement plan
## What exists now
`POST /api/event` accepts a small allow-list of events and writes **one structured log line to stdout** (`{"evt":"proximo", ...}`): `gauntlet_start, round_cleared, round_passed, gauntlet_complete, hint_used, search_miss, share_copied` (the Lineup; internal name gauntlet) with mode (daily or practice), round, guess count, hint level, total score and (for search misses only) the first 40 characters typed. The first-party events set no cookies, store no IP and carry no user id. Host log viewers (Vercel Logs) can filter and export these lines.

## Daily aggregates (optional store)
When an Upstash Redis (or Vercel KV) database is connected, each event is also counted into one hash per Eastern puzzle day, `px:d:<YYYY-MM-DD>` (counters such as `start:daily`, `cleared:daily:3`, `guesses_sum:daily:3`, `score:daily:15`), kept about 400 days. Search-miss terms go into a monthly sorted set `px:miss:<YYYY-MM>` capped at the top 500 and expiring after 90 days. Without the env vars nothing is stored and nothing breaks; the stdout line is always written. The private `/admin` page reads these counters. See `docs/ADMIN_DASHBOARD.md`.

The event schema also accepts an optional `src` (up to 24 characters, `a-z0-9_-`), counted per day on `gauntlet_start` for a future campaign tag. The client does not send it yet.

## Questions it answers
Solve rate, pass rate and median guesses per round (tune band assignment and grade thresholds) · completion rate per Lineup · hint usage by level · give-up rate · search failures (missing nicknames and players) · share rate.

## Privacy
Search-miss text could in theory contain anything a user types; it is truncated, never joined to an identity, and should be reviewed monthly and dropped if not useful. No consent banner is needed for this design in most jurisdictions because nothing is stored on the device for tracking, but confirm with counsel before a commercial launch (B5 in the owner handoff).

## Later (needs approval)
Retention (returning players) and UTM source splits need a client-side signal and are planned as admin dashboard phase 3. Vercel Web Analytics (`@vercel/analytics`, cookie-less) is mounted from `components/VercelAnalytics.tsx` on Vercel builds only (it renders when `process.env.VERCEL` is set, so local builds and e2e never request `/_vercel/insights`). It supplies page views, referrers, UTM sources, countries and devices; `/admin` is excluded through `beforeSend`. Enable it under the Vercel project Analytics tab. The first-party admin dashboard remains the source for game events (funnel, hints, grades, search misses).


## Google Analytics 4

`components/GoogleAnalytics.tsx` loads gtag (measurement id `G-1Y19PELJXE`, `lib/client/ga.ts`) on Vercel builds only and never in `/admin`. Consent mode: ad storage, ad user data and ad personalization are always denied and Google signals are off; analytics storage starts denied in the EEA, UK and Switzerland (`CONSENT_REGIONS`) and granted elsewhere. Visitors with a `Europe/*` browser time zone who have not chosen see `components/AnalyticsNotice.tsx`; the choice lives at `proximo:v1:analytics-consent`. `api.event` also forwards `gauntlet_start`, `round_cleared`, `round_passed`, `gauntlet_complete`, `hint_used` and `share_copied` with only mode, round, guesses, hints and score; search terms and sources never leave the first-party endpoint. The CSP allows `www.googletagmanager.com` (script, img, connect) and `*.google-analytics.com`, `*.analytics.google.com` (img, connect). Add an internal-traffic filter in GA for the owner's own visits.
