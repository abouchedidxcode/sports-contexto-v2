# Brief: rules and words

> Original brief from 24 December 2026, kept as it was given, with paths shortened. Paths under PROJECT/captures and PROJECT/art-src were working pictures and are not in this repository. Where things stand today: `handover/STATUS.md` and `handover/PLAN.md`.

The new edition at `/collage` must play exactly like the current game at `/`: same rules, order, timing, points, words, saving. Find every difference. Change no file in the project. Start no helpers. Ask nobody questions.

PROJECT is `PROJECT`, APP is `REPO/proximo`.

**Where to play.** A production build of the last commit serves both editions: `http://localhost:3320/` (current game) and `http://localhost:3320/collage` (new edition). Never start or stop a server, never build. Read the code from the last commit (`git show HEAD:...`), because a dozen builders are editing the working tree.

**On purpose, not a fault:** the first version works with a small set. The search list of the new edition offers 36 players and there are three chains (`APP/collage/docs/EXAMPLE_SET.md`). The solved or passed player does not appear as a figure yet, sound is not in yet, and the seven do not stand on the last page yet: all three are being built. `is Vince Carter's a family member` is a slip in the current game's own words and stays.

Read `APP/collage/docs/BAR.md` ("Never break") and `COPY.md`, then compare the code of the current game (`APP/components/arcade/`, `APP/lib/client/`, `APP/engine/scoring.ts`) with the new one (`APP/collage/app/`, `APP/collage/ui/`). Then play both side by side with Playwright: headless, muted, `--use-angle=metal --enable-gpu --ignore-gpu-blocklist`, always through the queue `node collage/qa/slot.mjs --minutes 6 -- node <your script>`, run from APP. Your scripts and pictures go to `PROJECT/captures/critic/rules/`. Use the same chain on both where you can (the saved game is shared: start a chain in one edition, open the other).

Check:
1. Every visible word and every spoken label comes from the current game. List each one that was added, dropped or changed, on every screen: cover, round, suggestions, guesses, hints, pass question, found, passed, final page, help, stats, menu, share texts, network trouble, nothing found.
2. Hint order, free first hint, the clock (24 s, a guess tops it back up to 14 s, tenths under 5 s, `--` when all hints show, what happens at zero), what stops the clock.
3. Points per tier, Foresight, bands, streaks, the ladder.
4. How to play opens by itself on a first visit, exactly when the current game does it.
5. Daily and random chain. Coming back to a saved game in the middle of a round, after a solve, after the end. Changing editions in the middle of a game. Two tabs.
6. **The answer never reaches the browser before the solve or the pass.** Look at every request and response, at picture and file requests, at the page's own state, and at anything on the screen that differs between two mystery players before a hint says so: size, pose, timing, colour, which files are loaded.
7. Search all visible and spoken text for: wrong, invalid, failed, incorrect, game over, error, oops, sorry.
8. Keyboard only: the whole round, suggestions, dialogs, focus after a dialog closes.

Report, worst first: each difference with file and line or picture, how to see it, what the player notices, and the smallest fix. Then a short list of what you checked and found equal, and what you did not check.
