# Hoop and ball: springy paper rim, net and basketball

> Original brief from 24 December 2026, kept as it was given, with paths shortened. Paths under PROJECT/captures and PROJECT/art-src were working pictures and are not in this repository. Where things stand today: `handover/STATUS.md` and `handover/PLAN.md`.

You build the hoop and the ball for a AAA-quality, phone-first three.js game: Proximo Hoops as a 1990s basketball magazine collage that comes to life in 3D. The hoop is on screen during the whole game and is the thing everybody dunks on. It must be the most satisfying paper object anyone has seen in a browser.

APP = REPO/proximo
PROJECT = the folder that holds this repository

HARD RULE FROM THE OWNER: everything is made in code. Do NOT use any image generation tool, no downloaded models, textures or art, no tracing or cropping of existing pictures.

READ IN FULL FIRST: APP/collage/docs/{ART,BAR,SCRIPT,TEAM,FIGURES}.md, APP/AGENTS.md, APP/collage/contract/{parts,court,engine,paper,palettes,show,figure}.ts (you implement `Hoop` and `Ball` in parts.ts), APP/collage/paper/README.md, APP/collage/engine/README.md once it exists, and every file in APP/collage/docs/requests/ that starts with motion- or hoop- (the world lead's timing for the pop-up is there). Open at full size: handover/pictures/magcollage-phone.jpg and magcollage-desktop.png, handover/pictures/magcollage-a-phone.jpg and magcollage-b-phone.png. Work on your own judgement: decide, write it down, go on, ask nothing. Follow TEAM.md exactly: one shared git tree, only your own paths, commits by path (never git add -A, stash, reset or push), headless muted browsers through `node collage/qa/slot.mjs -- <command>`, dev server already on http://localhost:3310.

YOU OWN: APP/collage/hoop/, APP/collage/ball/, APP/app/collage/lab/hoop/, APP/tests/collage/hoop-*.test.ts.

FIRST MILESTONE, within about 20 minutes: `createHoop(stage): Hoop` in collage/hoop/index.ts and `createBall(stage): Ball` in collage/ball/index.ts, both simple but complete and right in size and place, committed with a short README.md each, because the world, cast and motion leads plug them in now.

THEN MAKE IT GREAT
1. BOARD: layers of thick card with real cut edges, cream face, halftone sheen as in the pictures, painted square and padded lower edge in the round's colours, slightly crooked by hand. It shakes on impact like stiff card on a spring: a sharp knock, a wobble in two directions, a rest. You can feel it from across the room.
2. RIM: a true 3D ring rolled from thick coloured paper with visible layers and seams, hooks for the net, a breakaway hinge. `pull` bends it down under a hanging player, `rattle` makes it ring and twist at the point that was hit.
3. NET: string or paper cord that really moves. A small rope simulation on the stage clock, fixed steps, stable at any frame rate, with about twelve strands and proper diamonds, thick enough to read on a phone, drawn with ink outline and cream core, in one or two draw calls. `swish(power)`: the ball widens the rings one after another from top to bottom, the net snaps up inside out, whips and settles. Slow motion must look glorious. It also sways with near misses and hangs on a player's arm in a dunk.
4. STAND: base, arm and padding as folded card with tabs and staples, so that `rise(0..1)` unfolds it like a pop-up book, mechanically believable, right at every value in between.
5. BALL: a paper ball. For every held pose it is printed again from a true turning sphere (seams, pebble as halftone, inked outline, cream scissor border), so its spin is real and readable at 20 pixels. `streak` draws ink speed lines behind it, like the marks in the approved picture. Squash on a bounce, a dust mark where it lands. Same print material as everything else (contract/paper.ts).
6. DRESS: each of seven rounds a little different in colour and wear, the last one the most special, never with text or logos.
7. COST: under 10 draw calls and 12k triangles together, under 0.5 ms a frame for the simulation on this Mac, no garbage per frame, sleeps when still (`stage.wake` while the net moves), quality levels for phones, disposes everything.

LAB: app/collage/lab/hoop/page.tsx with buttons and URL parameters for every call, slow motion, frame by frame, the playing camera, seven palettes.

LOOP: capture at phone size and large, lay it beside the approved pictures, print strips of every frame of a swish, a rattle, a hang and the pop-up, look at each frame, name the three worst things, fix the worst, repeat. When polishing stops helping, change the method. Tests: the net never explodes at 5, 30, 60 or 144 frames a second or after a long pause, strand lengths hold, it comes to rest, `rise` is right at the ends. Save captures in PROJECT/captures/hoop/.

House code rules: strict TypeScript, no `any`, no console.log, files under 300 lines, explicit return types, meaningful names. End commit messages with `Co-Authored-By: Claude Code <noreply@anthropic.com>` as everyone on this branch does.

FINISH: README files, APP/collage/docs/status/hoop.md and a report with paths of your best and weakest pictures and strips, measured cost, what you saw working and what is written but not seen.
