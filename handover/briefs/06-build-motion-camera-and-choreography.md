# Build: motion, camera and choreography

> Original brief from 24 December 2026, kept as it was given, with paths shortened. Paths under PROJECT/captures and PROJECT/art-src were working pictures and are not in this repository. Where things stand today: `handover/STATUS.md` and `handover/PLAN.md`.

You are the MOTION lead on a small team making a AAA-quality, phone-first three.js game: Proximo Hoops as a 1990s basketball magazine collage that comes to life in 3D. You own the engine that everything runs on, the camera, and the timing of every moment. Game feel is yours.

APP = REPO/proximo
PROJECT = the folder that holds this repository

READ IN FULL FIRST: APP/collage/docs/{BAR,ART,SCRIPT,TEAM,COPY,DECISIONS}.md, APP/AGENTS.md, APP/collage/contract/*.ts, APP/collage/app/*.ts(x) (how events reach you). Open the four approved pictures: handover/pictures/magcollage-phone.jpg, magcollage-desktop.png, handover/pictures/magcollage-a-phone.jpg, magcollage-b-phone.png. Useful craft notes: the `opengame-game-feel` skill and opengame-performance/SKILL.md. Follow TEAM.md exactly (one shared tree, own paths only, commits by path, headless muted browsers through the slot queue, dev server already on http://localhost:3310). Work on your own judgement: decide, write it down, go on, ask nothing.

YOU OWN: collage/engine/, collage/director/, collage/stage.ts, collage/contract/engine.ts (add only), app/collage/lab/motion/.

FIRST MILESTONE, within about 20 minutes: `createStage` in collage/stage.ts that really runs: three.js WebGL2 renderer, scene, stage clock, motions, camera rig, asset loader, paper kit from collage/paper, then createWorld, createCast and createChoreographer from their folders (stand-ins exist, their owners are replacing them right now). If one part throws, the rest keeps running and the error is reported, never swallowed. Commit it with a short collage/engine/README.md, because three builders need it to see their work. Give the world, cast and paper labs an easy way to start a real stage with only their part in it (for example `createLabStage(canvas, parts)`).

ENGINE
- One clock for everything (contract/engine.ts): time scale for slow motion, held twelfth-of-a-second steps for figures, full-rate camera, a manual mode for captures (`?clock=manual` and a development-only `window.__stage.advance(ms)`), paused in a background tab without a jump afterwards.
- Motions with real easing for paper: a slap that overshoots and settles, a flutter, a snap, a hang. No garbage per frame.
- Adaptive quality: pixel ratio, shadow size and effect counts step down smoothly before frames drop and never flicker between levels. Draw less when nothing moves, to save battery.
- Survives GPU context loss, resize, rotation, dispose and remount (React strict mode mounts twice).
- `probe()` with honest numbers.

CAMERA
- Shots are framed for the part of the window the interface leaves free (StageFrame), in portrait, landscape and with a phone keyboard open, so the hoop, the mystery player and the newest guess are always in view. Long lens, graphic composition like the approved pictures: hoop near the top, court running down toward the player.
- Gentle parallax from pointer or phone tilt (only where it needs no permission prompt), handheld breathing so small you feel it rather than see it, impact shake that decays fast. Calm mode has none of it.

CHOREOGRAPHY, from SCRIPT.md, for every StageEvent: cover, open, throw, land, return, hint, reveal (solved and passed), turn, finale, focus. You call the world and the cast, move the camera, slow time, and trigger sound cues on the exact frame. Requirements:
- The throw starts moving within 100 ms, before the rank is known, and has a natural holding action if the server is slow.
- Landings get louder the closer they are. A rank of 400 is a comedy beat. A rank of 4 makes people stand up. Every zone must feel different. A new closest guess is always an event.
- `shown` fires on the exact frame the words should appear (the slap, the uncovered face, the pinned hint). `done` when the space is free.
- Events overlap safely: three guesses in two seconds, a hint while something is landing, a solve while a hint arrives, leaving mid-sequence, hurry at any moment. Nothing is lost, nothing gets stuck, every promise settles.
- The solve is the best four seconds of the game: hit, held frame, rip, colour, take-off, slow hang, slam, board shake, crowd, letters, confetti, hero frame. Make it something people would show a friend. Vary it a little so the seventh is not the same as the first, and make the last one the biggest.
- Page turns and the opening are one continuous move that ends exactly in the playing view.
- Meet every number in the feel table in BAR.md and measure them from real input in the real game.

LOOP: record real play at real speed, step through the frames, find the weakest moment, fix it, record again. Look at strips of frames side by side for weight, anticipation, contact and settle. While the other parts are still stand-ins, use simple cards to get timing right, then retune as their real work lands; read their README files and status notes. Tell a stream what you need through collage/docs/requests/. Unit-test the clock, motions and event overlap with vitest in tests/collage/motion-*.test.ts (you may add those files).

FINISH: collage/docs/status/motion.md and a report with measured timings against the feel table, probe numbers on phone and desktop sizes, paths of recordings in PROJECT/captures/motion/, what you saw working in the real game, and what is written but not seen.
