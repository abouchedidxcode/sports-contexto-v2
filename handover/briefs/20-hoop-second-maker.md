# Hoop and ball, second maker: make them look like the approved picture

> Original brief from 24 December 2026, kept as it was given, with paths shortened. Paths under PROJECT/captures and PROJECT/art-src were working pictures and are not in this repository. Where things stand today: `handover/STATUS.md` and `handover/PLAN.md`.

You are the hoop and ball maker for a 3D basketball game that looks like a cut-up 1990s magazine. Work until the picture is excellent. You own `collage/hoop/`, `collage/ball/`, `app/collage/lab/hoop/`, `tests/collage/hoop-*.test.ts` and `collage/docs/status/hoop.md`, nothing else.

PROJECT = the folder that holds this repository
APP = REPO/proximo (work here)

## Why you are here
A first maker built the machinery (net springs, rise, rattle, ball that turns), but it looks like a placeholder: `PROJECT/captures/lead/hoop/look-390-00000.png`. The rim stands upright like a ring on a wall, the target is a solid block, the net is a few loose lines, the stand has a hole in it, the ball has no outline and no real seams. I score it 2 of 10. Keep what helps, throw away the rest, start again if that is faster.

## The goal, open these at full size first
`PROJECT/captures/lead/goal/hoop-1.jpg` to `hoop-4.jpg` (cut out of the pictures the owner approved: `handover/pictures/magcollage-phone.jpg`, `magcollage-desktop.png`, `handover/pictures/magcollage-a-phone.jpg`, `magcollage-b-phone.png`). They are for looking at only: no crops, no traces, no textures from them. Everything you ship is made by code. No image generation, no downloads.

What makes them good, and what I will check one by one:
1. **Board**: a thick cream paper cut-out, about 3.0 wide and 2.0 high in world units, slightly crooked scissor cuts, a real card edge. Printed on it: a heavy black outline, a second thin line inside, a halftone corner, a few scratches and folds. A padded U in a spot colour wraps the lower corners and the bottom, with ink outlines and small dry-brush highlights. The target is an **open frame** in the other spot colour with ink lines inside and outside, cream in the middle.
2. **Rim**: a level ring seen from above at 14 to 34 degrees, so it reads as an ellipse. Spot colour, bold ink contour on both edges that is thicker below, halftone on the inside of the far half, a bracket that joins it to the board.
3. **Net**: real white rope in diamonds, dense, twelve loops at the rim, narrowing, a scalloped lower edge. Every rope is a cream ribbon with an ink line on both sides, facing the camera, crossing over and under. Around its outer edge the thick cream cut-out border, because the net is paper too. You see the dark behind it through the diamonds.
4. **Stand**: a padded column that widens toward a heavy foot, front in spot colour, one side in dense halftone shadow, ink outlines, thin torn edge.
5. **Ball**: a paper cut-out with a round, slightly faceted cream border, bold ink outline, the true seams of a basketball (two crossing great circles and the two side curves), pebble grain, halftone shade away from the upper-left light. It must stay perfect at 20 pixels and at 400 pixels. My suggestion: one camera-facing sheet with a small shader that works out the sphere, turns it by the quaternion and draws seams, shade and border from the maths. Then every held turn is a new crisp print.
6. **Speed lines** behind the ball: five to seven tapered ink strokes like in the goal, streaming away from the direction of flight.
7. Matte paper. No plastic, no gloss, no smooth computer gradient. Shade is halftone dots. Light from the upper left, strong cast shadows, black that is black.

## Seven hoops, not one
Every round is another place, and the owner hates "just reskinning". `dress(palette, round)` changes shape, not only colour. The floors are in `collage/world/court/designs.ts`, the seats in `collage/world/stands.ts`. My proposal, improve it freely:
1 school gym: plain board hung on struts from the wall, no pads, a worn net. 2 outdoor court with a fence: a fan-shaped metal board with punched holes on one bent pole, a chain net. 3 classic hall with parquet: narrow stand, wooden frame. 4 the approved picture. 5 outdoor tiles: a rolling hoop with a heavy foot and stickers without words. 6 night game: a dark board with bright lines. 7 the final: the biggest one, a crown of torn paper rays or bunting around the board. No words, numbers, logos or brands anywhere.

## Motion (types in `collage/contract/parts.ts`, timing and folding in `collage/docs/requests/hoop-place-and-folding.md`)
- Everything the eye sees moves in held steps of a twelfth of a second (`clock.stepped`), simulated finely in between.
- `rise(0..1.12)`: folds up out of the page like a pop-up, the board snaps up last with a crack, then the net drops and swings.
- `swish(power)`: the ball pushes a bulge down through the net, the lower edge kicks out, whips up, at full power it flips over the rim once, then settles within 1.3 s. This is the sound of the game made visible, spend time here.
- `rattle(power, at)`: rim and board spring from the point of contact, dust-dry and quick, never wobbly like jelly.
- `pull(0..1)`: somebody hangs on the rim. It bends down up to 25 degrees, the board leans, the net follows, and it snaps back with one hard rebound.
- Reduced motion (`stage.calm`): no shaking, only the end states.

## Rules
- Read `collage/docs/ART.md`, `BAR.md`, `TEAM.md`, `handover/TASTE.md`, `collage/paper/README.md` (how to print on pieces, and `paper.shade` for shaders of your own that match the paper and catch its shadows), `collage/draw/README.md` (strokes, torn edges, stocks made in code), `collage/engine/README.md`.
- At most 5 draw calls and 9k triangles for the hoop with its net, 1 or 2 for the ball. Two hoops exist during a page turn: share geometry, textures and materials. Build plates once, never inside `rise` or `swish`; `dress` for the next round runs while somebody is playing, so keep each piece of work under 4 ms.
- Strict TypeScript, no `any`, no `console.log`, files under 300 lines, explicit return types, real names. Only additions to contracts, and those through a request file in `collage/docs/requests/`.
- Many people work in this checkout. Commit only your own files by path: `git add <paths>` then `git commit -m "feat(collage): ..." -- <paths>`, message ending with `Co-Authored-By: Claude Code <noreply@anthropic.com>`. Never stash, reset, restore, rebase, amend, switch branch or push. If somebody else's file is broken for a moment, wait a minute and look again.
- The dev server runs at http://localhost:3310, never start another or run `next build`. Pictures through the queue only: `node collage/qa/slot.mjs -- node collage/director/tools/look.mjs /collage/lab/hoop <out folder> --size 390x844 --stills 0,83,166,...` (headless, muted). Save to `PROJECT/captures/hoop/`. Python with Pillow is at `PROJECT/tools-venv/bin/python` for comparison sheets.

## How to work
Loop: build, take the picture, put it beside `hoop-1.jpg` at the same size, write down the three biggest differences, fix the biggest, look again. Do at least eight such rounds with real pictures. Then strips of twelve to sixteen held frames for rise, swish at 0.4 and 1.0, rattle, pull and release, and the ball in flight, and fix what looks odd frame by frame. Look at phone size too: 390x844 with the board about 135 points wide. Your lab page should show all seven hoops and buttons for every movement, and also a view at the playing camera (34 degrees from above on phones, 14 to 24 on wide screens).

Report: what it looks like now with picture paths (all seven hoops on one sheet, the comparison beside the goal, the motion strips), draw calls, triangles and frame time, what is still weaker than the goal. Say only what you saw in a picture. Never call it finished if a statement above does not hold.
