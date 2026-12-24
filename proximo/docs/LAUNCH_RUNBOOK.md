# Proximo Hoops launch runbook

For the owner. No coding needed. Follow the steps in order and do not skip the checks. Wording for Vercel screens is deliberately general; if a button is labelled a little differently, look for the closest match.

Launch Monday is **2026-10-19** (puzzle #1). Before that date the site shows a throwaway "preview" puzzle (number 0) that never uses a scheduled daily chain.

---

## 1. Vercel project settings

Create a **new** project (do not reuse `nba-contexto`) and set:

1. **Project name:** `proximo-hoops`
2. **Root directory:** `proximo` (the app lives in this folder, not the repo root)
3. **Framework preset:** Next.js
4. **Node.js version:** 22.x (under Settings, then General)
5. **Environment variables** (Settings, then Environment Variables). Add each for **both Production and Preview**:
   - `PROXIMO_SECRET`: a random string of **40 or more characters**. Generate it in your password manager and store it there. Never paste it into chat, email, a document or the repo. **Never change it after launch** (section 7). The app refuses to serve puzzles if it is missing or shorter than 16 characters; that is deliberate.
   - `PROXIMO_EPOCH`: `2026-10-19`
6. **Deployment protection:** off, for Production and Preview, so phones and the verify script can reach the site without a login. (Look under Settings, then Deployment Protection.)
7. Do not add any build command override. The data is committed in the repo, so the default build is enough.

If you add or change an environment variable after a deployment exists, redeploy; existing deployments keep the values they were built with.

## 2. Deploy a preview and read the build log

1. Connect the Git repository to `proximo-hoops` if it is not already.
2. Make sure the branch `claude/proximo-phase3-connected7` is pushed to GitHub. Vercel creates a Preview deployment for each pushed branch. You can also open the Deployments tab and pick that branch.
3. Open the deployment and read its build log. You want to see the build finish and the routes listed (including `/api/gauntlet`, `/api/guess`, `/api/hint`, `/api/reveal`, `/api/carry`, `/api/event`). Red error lines or "Build failed" mean stop and send the log to the assistant.
4. Copy the preview address (it looks like `https://proximo-hoops-xxxx.vercel.app`).

## 3. Run the verification script

On your computer, in a terminal, from the `proximo` folder:

```
node scripts/verify-deploy.mjs https://YOUR-PREVIEW-ADDRESS --expect-epoch=2026-10-19
```

It needs Node 22 only. It sends about 30 small requests, never reveals today's answer, and never prints or needs any secret. Add `--json` for machine-readable output. Against your own computer use `http://localhost:3000`.

Each line begins with a result:

- **PASS**: the check is fine.
- **WARN**: worth a look, not a blocker. Common ones:
  - `response time ... > 2000 ms` on the first request: a cold start. Run the script again; if it stays slow, tell the assistant.
  - `robots.txt - 404`: the site publishes no robots file, so search engines treat everything as allowed. Expected today.
  - `rate-limit probe` shows a 429: another visitor or earlier run used up the per-minute allowance. Wait a minute and rerun.
  - `guess round-trip` says the guess happened to solve the round: harmless, the script tries another player.
- **FAIL**: do not launch. Typical meanings:
  - `daily info ... got 500 (is PROXIMO_SECRET set ...)`: the secret is missing or too short for that environment. Fix the variable and redeploy.
  - `puzzle number` or `date` mismatch: `PROXIMO_EPOCH` is wrong or missing for that environment.
  - Any `security header` or `Content-Security-Policy` FAIL: a header is missing; send the output to the assistant.
  - Anything about `answer`, `player names` or `answer-bearing body`: the secret answer may be reaching the browser. Treat as an emergency, do not launch, and contact the assistant.

The script exits with code 1 if anything FAILed, and prints "Good to go" only when nothing did. For a deliberately unconfigured test (no `PROXIMO_SECRET`), `--expect-fail-closed` checks that the site refuses to serve puzzles with a plain server error and no details.

Before launch day the daily check should report `#0 (pre-launch preview)`. On or after 2026-10-19 (Eastern time) it should report `#1`, then `#2`, and so on.

## 4. Phone playtest checklist

On a real phone, using the preview address (try a second phone or browser if you can). Tick each one:

- [ ] Title screen loads, reads "Proximo Hoops", and looks right (no overlapping text).
- [ ] "How to play" shows all **5 slides** and you can move through them and close it.
- [ ] Play a **full chain**: seven players from WARM-UP up to FINAL BOSS, solving or passing each.
- [ ] **Hint ladder**: ask for hints one after another; each reveals a new, more specific clue; a free hint appears after enough guesses.
- [ ] **Typing layout**: tap the guess box, the on-screen keyboard opens, and the box, suggestions and buttons remain visible and tappable (nothing hidden behind the keyboard).
- [ ] Far-off guesses are shown as farther or closer with a zone, never as an error, and guesses are unlimited.
- [ ] **Share page** at the end: the result looks right, and Share or Copy produces text with no player names.
- [ ] **Play another chain** starts a fresh practice chain with a different set of players.
- [ ] Close the tab and reopen it: progress was saved.
- [ ] Reload during a round: you land back where you were.

Any visual or wording problem: take a screenshot and note the phone model.

## 5. Release branch (so later work cannot change the live game)

1. Ask the assistant to create a fixed branch named `release/proximo-launch` from the exact commit you tested, and to tell you the commit ID. Check that the commit ID matches the one in the preview deployment's details.
2. In Vercel, Settings, then Git, set **Production Branch** to `release/proximo-launch`.
3. After this, new work on other branches only produces Previews. The live site changes only if something is pushed to `release/proximo-launch`, and that should happen only for the fixes described in section 7.
4. Trigger the first Production deployment (push to the release branch, or redeploy from the Deployments tab). Confirm its build log is green, then run the script against the production `.vercel.app` address before touching any domain:

```
node scripts/verify-deploy.mjs https://YOUR-PRODUCTION-ADDRESS --expect-epoch=2026-10-19
```

## 6. Switch the domain (playproximo.com)

Timing: do this on **Monday evening** (launch day, after the day has settled), or earlier if the old site can safely be replaced. Do **not** do it during opening night traffic, and not within an hour of midnight Eastern, when the day rolls over. Have 30 minutes free and your phone nearby.

1. Confirm section 5's production check passed.
2. Open the old project `nba-contexto`. Under Settings, then Domains, **remove both** `playproximo.com` and `www.playproximo.com` (if the www variant is attached). Write down exactly which domains you removed and whether any redirect was set between them.
3. Open `proximo-hoops`. Under Settings, then Domains, **add both** domains. Set the same primary/redirect arrangement you wrote down.
4. If Vercel shows DNS records to change, follow what it shows; if the domains were already pointed at Vercel, no DNS change is normally needed. Wait until each domain shows the **green check** (valid configuration). This can take a few minutes. Do not proceed while it shows an error or "pending".
5. Verify, using the real domain:

```
node scripts/verify-deploy.mjs https://playproximo.com --expect-epoch=2026-10-19
```

Then open it on your phone and play the first round.

**Rollback (if anything is wrong, do this immediately):**

1. In `proximo-hoops`, Settings, then Domains, **remove both** domains.
2. In `nba-contexto`, Settings, then Domains, **add both back** (with the same redirect arrangement as before).
3. Wait for the green check, then open the site and confirm the old game is back.
4. Tell the assistant what the verify script said. Nothing is lost: the new project stays intact and can be tried again.

## 7. Freeze rules after launch

1. **Never change `PROXIMO_SECRET`.** It determines every daily chain. Changing it silently swaps the answers for all future days and breaks anything saved by players.
2. **Never change `PROXIMO_EPOCH`** once players have used the site. It defines which day is puzzle #1.
3. **Avoid rebuilding data.** The data version is mixed into the seed of each daily chain, so regenerating the player data or bands can change the chains for every future day (and possibly today). Do not run data builds on the release branch casually.
4. Keep working on other branches; only `release/proximo-launch` is live.
5. **A safe data fix** looks like this: (a) the assistant makes the smallest change on a separate branch, (b) it confirms the data version string (the `version` in `data/pack/pack.json` and `data/pack/gauntlet-bands.json`) did not change, or if it did, shows that the next 14 daily chains are identical before and after, (c) tests pass, (d) you review the change summary, (e) it is applied to `release/proximo-launch` during a quiet hour (not near midnight Eastern), (f) you rerun the verify script on production. Anything that cannot meet (b) waits until you have chosen a clean cut-over day, and today's and past puzzles must not change.
6. Environment variable edits need a redeploy to take effect. Do not make them on launch day unless something is broken.

## 7a. Nightly schedule health check

A GitHub Actions workflow (`.github/workflows/schedule-health.yml`) replays the daily chains with the real secret every night at 04:40 UTC and checks the next 60 days. It never prints a player name or id: only counts, booleans, band labels, link kinds and keyed hashes.

**One-time setup (owner):** in the repository, Settings, Secrets and variables, Actions, add a repository **secret** named `PROXIMO_SECRET` with the same value as production. Type it into GitHub directly; never paste it in chat. Optionally add a repository **variable** `PROXIMO_EPOCH` (defaults to 2026-10-19; it must match production).

**Reading the result:** open the run and read the summary on its page.
- "all clear" means every one of the 60 days passed its checks (valid links, four hints, no name leaks, no repeats inside the sit-out window, franchise cap).
- A FAIL lists the day, the round number and a plain problem text.
- "Drift" means a day that was already planned in the previous night's run now has a different chain hash: the secret, the bands or the data changed. Treat this as an alarm: see rule 5 above before touching anything.
- A failing run opens or updates one issue titled "Schedule health check failed".

To run it locally: `PROXIMO_SECRET=<prod> npm run schedule:health` (add `--markdown`, `--days=N`, `--from-day=N`, `--out file.json`, `--compare file.json`).

## 8. Tuesday-morning checklist (day after launch)

- [ ] Rerun the **current-team check** (the verified current-teams ledger described in `docs/DECISIONS.md`, D43) for any trades or signings over the weekend. Ask the assistant to run it and show you the list of players whose team changed. Changes to display data follow the safe-fix rules in section 7.
- [ ] Run the verify script against production and confirm it reports puzzle `#2` for Tuesday's date:

```
node scripts/verify-deploy.mjs https://playproximo.com --expect-epoch=2026-10-19
```

- [ ] Play today's puzzle on your phone and check the share text.
- [ ] Look at the Vercel project's runtime errors/logs for any red entries since launch.
- [ ] Confirm nothing was pushed to `release/proximo-launch` unexpectedly.
- [ ] Note any player feedback for the next release branch; do not hot-fix unless it is a real breakage.
