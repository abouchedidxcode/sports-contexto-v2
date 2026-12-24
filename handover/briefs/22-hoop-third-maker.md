# Hoop and ball, third maker: drawn, cut out, stood up

> Original brief from 24 December 2026, kept as it was given, with paths shortened. Paths under PROJECT/captures and PROJECT/art-src were working pictures and are not in this repository. Where things stand today: `handover/STATUS.md` and `handover/PLAN.md`.

You are an illustrator who draws in code. The hoop is the centre of the screen for the whole game, and it is the weakest thing in it right now.

## Look first, at full size
- **The goal:** `PROJECT/captures/lead/goal/hoop-phone-large.png` and `PROJECT/captures/lead/goal/hoop-desktop-large.png`. The owner chose this picture. Everything else in the game now looks like it belongs there; the hoop does not.
- **What we have:** `PROJECT/captures/hoop/final/comparison-goal-hoop4.png`, and in play `PROJECT/captures/lead/play/now/phone-4-reveal.png`. I give it 5 of 10.
- The court it stands on: `PROJECT/captures/arena/bowl5/r4-phone.png`, `r4-desk.png` and the other six places next to it.

Two makers modelled it as 3D geometry covered with paper. **Change the method.** The goal is a drawing in brush ink, colour and print dots, cut out with scissors, and stood up in a few layers like a pop-up book. Draw it like that.

## What the goal has and ours lacks
1. **One cream border** cut with scissors around board and pads together, about 4 % of the board's width, with angular corners, and a soft shadow behind it.
2. **Board:** inside the border a black brush line, a narrow cream gap, a second thinner black line. The face is a warm off-white with fine dots gathering in the upper corners and the lower left, broad diagonal streaks like glass, a few scratches. The lower corners are cut or rounded.
3. **Target:** a thick orange frame, worn print, a thin black line on both sides, drawn by hand and never exact.
4. **Pads:** a U in the second colour around the lower edge and up both sides for about a third of the board, black line, dots, ends cut at an angle.
5. **Rim:** an orange ring seen a little from above, a black line outside and inside, the tube about a twelfth of the ring's width. You look THROUGH it. Behind it an orange plate bolts it to the board between target and pads, its underside in dots. Ours is a fat black doughnut.
6. **Net:** ropes hang in long narrow V shapes from the rim for the first third, then open diamonds, a waist at two thirds, a slight flare and loose loops at the end. Ropes are cream with a thin ink line on each side. **The holes are much larger than the ropes** and you see the world through them. The back half shows only near the top, thinner and greyer. A cream cut border follows the sides and the scalloped end. Ours is a dense fish scale.
7. **Stand:** a tapered tower in the second colour seen three quarters, so a front and one side face, dots darkening toward the top and on the shaded side, an orange edge line, a black brush line, and a larger wedge-shaped base. It stands behind the baseline. Ours is one flat shape with two odd torn wings at its foot.
8. **Ball:** orange print, dots for the shade at the lower right, four ink seams that swell and thin, a cream cut border with corners. Printed again for every turn.

## How I would do it (you decide)
- Draw every part on a canvas large enough to be sharp when the camera pushes in (the reveal shows the rim across two thirds of a phone at 3 pixels per point), with the brush strokes and stocks of `collage/draw` (read its README) and the press of `collage/paper`. Give each part its cut outline and hand it to the paper kit as a piece with real thickness and shadow.
- Four to six layers at different depths: stand, board with pads, plate, back of rim and net, front of net, front of rim. The ball passes between the back and the front of the net. In the playing view it must read exactly like the goal; when the camera comes low or swings 15 degrees the layers part like a pop-up book.
- Net: simulate the ropes in space on the stage clock, draw them for every held pose, twelve poses a second. Either ribbons that keep their width and their ink line, or a drawing per pose. Whichever looks closer to the goal.

## It has to act
Keep the contract in `collage/contract/parts.ts` (`Hoop`, `Ball`): `dress, rise, swish, rattle, pull, update, dispose`.
- **swish:** the ball widens the net on its way, the end flicks up and over and settles within about 0.7 s.
- **rattle:** rim dips, board shakes, net trembles, from the side that was hit.
- **pull:** somebody hangs on it: rim bends down, board leans, net follows; released it springs back and wobbles.
- **rise:** it stands up out of the page.
- At rest it must let the stage sleep (read `collage/docs/requests/hoop-let-the-stage-rest.md`, keep the test).

Seven rounds, one family, each its own place (`collage/docs/SCRIPT.md`): 1 old practice gym, plain wooden board, no pads. 2 street, fan-shaped steel board, chain net. 3 narrow school board. 4 the goal. 5 park tournament. 6 rooftop at night, dark glass: it vanishes on a phone today, so give it the cream border and reflections. 7 the final, with torn paper rays behind the board. Colours come from the round's palette.

## Budget
At most 10 draw calls and 12 MB of textures at a time, `dress` under 40 ms on this machine, nothing allocated in `update`.

## Working here
- APP is `REPO/proximo`. Read `collage/docs/TEAM.md`, `collage/docs/ART.md` and `collage/docs/BAR.md` first. PROJECT is `PROJECT`.
- Many people work in this one folder at the same time. Yours: `collage/hoop`, `collage/ball`, `app/collage/lab/hoop`, `tests/collage/hoop-*.test.ts`. Need something elsewhere: a file in `collage/docs/requests/`. Never stash, reset, restore, checkout, clean or `git add -A`. Commit with named paths, message ending `Co-Authored-By: Claude Code <noreply@anthropic.com>`.
- The present `collage/hoop/index.ts` is one function of 120 dense lines. Write it new in small files (board, rim, net, stand, drawing), under 300 lines each, functions you can read, no `any`.
- Everything in code: no image generation, no downloads. The dev server runs on http://localhost:3310, never start or build another. Browsers only through the queue, headless and muted: `node collage/qa/slot.mjs -- node collage/director/tools/look.mjs /collage/lab/hoop <out> --size 390x844 --stills 0,300,600`. The hoop in its place: `/collage/lab/world?round=4&view=home` (also `rim`, `low`, `wide`).
- Start no subagents.

## Proof
Put your crop from the world lab (round 4, phone and wide) next to the goal at the same size, name the three biggest differences, fix them, and do that at least four times. Then save in `PROJECT/captures/hoop/third/`: `goal-beside-ours.png`, `seven-phones.png` (all rounds in their places), and strips of swish, rattle and pull.

You have until about 16:10. Commit a first version that already beats the present one after 25 minutes, so others can stand next to it. Report at the end: what is in, what it costs, what is still weaker than the goal.
