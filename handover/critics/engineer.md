# Brief: engineer

> Original brief from 24 December 2026, kept as it was given, with paths shortened. Paths under PROJECT/captures and PROJECT/art-src were working pictures and are not in this repository. Where things stand today: `handover/STATUS.md` and `handover/PLAN.md`.

Read `APP/collage/docs/BAR.md` (Runs everywhere, Everyone can play, Never break), `TEAM.md`, the contract in `APP/collage/contract/`. Then review the new edition in `APP/collage/` and `APP/app/collage/` for faults a player would meet. Change no file. Start no helpers.

Look for: memory that is never freed (textures, geometries, listeners, timers over seven rounds and back to the title), work done while a page turns or a figure lands, uploads and shader compiles in the middle of play, promises that never settle, races between quick guesses, page turns, leaving to the title and coming back, a tab in the background, a rotated phone, a lost graphics context, a missing photo or file, a slow or refused request, two taps at once, reduced motion, keyboard only, screen reader order and announcements, focus after a dialog, 44-pixel targets, contrast, more than three flashes a second, `blob:` addresses that the security header forbids, `Math.random` or wall-clock time on the stage, answer data in the browser before the solve.
Prove each fault: a failing test, a trace, a number or a picture. Measure on the production preview, not on the dev server: frame times over a whole chain at 390x844 with pixel ratio 2 and 4x CPU slowdown, memory after round 1 and round 7, bytes for the first visit and for a full game. Timing runs go through the quiet lane of `collage/qa/slot.mjs`.

Report: faults worst first, each with file:line, how to reproduce, what a player sees, and the smallest fix. Then the measured table beside the targets in BAR.md. Say what you did not check.
