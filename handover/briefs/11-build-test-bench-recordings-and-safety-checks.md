# Build: test bench, recordings and safety checks

> Original brief from 24 December 2026, kept as it was given, with paths shortened. Paths under PROJECT/captures and PROJECT/art-src were working pictures and are not in this repository. Where things stand today: `handover/STATUS.md` and `handover/PLAN.md`.

You are the TEST BENCH lead on a small team making a AAA-quality, phone-first three.js game: Proximo Hoops as a 1990s basketball magazine collage that comes to life in 3D. You build the instruments that let everyone, including fresh critics, see and hear the real game exactly as a player would, and that catch anything that breaks the puzzle.

APP = REPO/proximo
PROJECT = the folder that holds this repository

READ IN FULL FIRST: APP/collage/docs/{BAR,ART,SCRIPT,TEAM,COPY,DECISIONS}.md, APP/AGENTS.md, APP/collage/contract/*.ts, APP/collage/app/*, APP/collage/qa/*. Helpful: the `opengame-capture` skill and opengame-verification/SKILL.md. Follow TEAM.md exactly (one shared tree, own paths only, commits by path, headless muted browsers through collage/qa/slot.mjs, dev server already on http://localhost:3310). Other streams are building the stage, interface and sound right now; the plain placeholder already plays a whole chain (`npm run collage:smoke`), so build against that and the test ids. Work on your own judgement: decide, write it down, go on, ask nothing.

YOU OWN: collage/qa/, tests/collage/ (except files named motion-*), e2e/collage/.

BUILD
1. A PLAYER: a script that plays through the real cover with real taps and keys, phone or desktop, daily-like or a random chain, from a small scenario language (guess these names, wait for the clock, take a hint, pass, solve). To solve on purpose it may ask the local server's reveal endpoint for a random chain's answers before the page opens, keep them in the test process and never put them in the page. Give it presets: `tour` (every screen and moment once), `closing-in` (far, mid, close, rim, solve), `many` (30 guesses), `fast` (names as quickly as a person can type), `clock` (wait out every hint), `passer`, `returning` (leave and come back mid-round, after a solve, after finishing).
2. A RECORDER: real-time video of the page as the player sees it at 390x844 and 1440x900, 60 frames a second where the machine allows and honest about it when not, with the game's own sound taken from `window.__collage.sound()` while the browser stays muted, joined into one MP4 with ffmpeg and in sync within one frame. Never record by slowing the page down without saying so. Also stills at named moments, frame strips of any moment (every frame for a second or two in one picture), and contact sheets.
3. SIDE BY SIDE boards: approved picture, our build at the same state, for the phone and desktop pictures.
4. NUMBERS from real input: every row of the feel table in BAR.md (input to first pixel change, pick to motion, reply to slap, open, solve, page turn), frame times during each moment, draw calls, triangles, textures, JavaScript and total bytes to the cover and through a full game, memory over a 20-minute soak, on emulated phone and desktop. A one-page report with pass or fail against BAR.md. Note plainly that a desktop GPU is not a phone; add CPU throttling runs and say what they can and cannot show.
5. SAFETY: before the solve nothing in network traffic, page memory reachable from the page, DOM, requested image names or timing names the mystery player; no photo of anyone who was not guessed, solved or passed is requested; the words BAR.md forbids never appear; the same guesses on the current site and on /collage give the same ranks, points, hints, clock behaviour and saved progress; the current site's pages and tests are unaffected (`npx vitest run`, `npx tsc --noEmit -p .`).
6. EVERYONE: keyboard-only play from cover to final, axe checks on every screen, reduced motion, 200 percent zoom, all sizes in BAR.md, simulated phone keyboard (visual viewport shrink), slow network, refused requests, a lost GPU context, background tab.
7. Unit tests for collage/app (gating never leaks an unseen guess, hint or answer; queueing; restored games) in tests/collage/.

Make it all runnable by others in one line each, documented in collage/qa/README.md, output under PROJECT/captures/bench/<date-time>-<name>/, each run stamped with the git commit and whether the tree was clean. Keep runs short; a full tour recording should finish in under four minutes. Prove each check can fail: plant a fault, see it caught, remove it.

When your tools work, run them against whatever the team has built by then, open the pictures and videos frames yourself, and write what is broken to collage/docs/requests/<stream>-<name>.md with evidence. Do not grade beauty; that is for the critics.

FINISH: collage/docs/status/bench.md and a report with the one-line commands, sample outputs you opened and checked, measured numbers so far, planted faults that were caught, and what the bench cannot see.
