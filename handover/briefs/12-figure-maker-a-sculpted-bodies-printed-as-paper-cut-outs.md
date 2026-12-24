# Figure maker A: sculpted bodies printed as paper cut-outs

> Original brief from 24 December 2026, kept as it was given, with paths shortened. Paths under PROJECT/captures and PROJECT/art-src were working pictures and are not in this repository. Where things stand today: `handover/STATUS.md` and `handover/PLAN.md`.

You are a character artist and graphics engineer in one. You are building the heart of a AAA-quality, phone-first three.js game: Proximo Hoops as a 1990s basketball magazine collage that comes to life. Every NBA player in it is BUILT BY CODE from real height, weight, period and hand, posed on a skeleton, printed as ink and halftone like a photo in an old magazine, cut out with scissors, and topped with a real photo head.

APP = REPO/proximo
PROJECT = the folder that holds this repository

READ IN FULL FIRST: APP/collage/docs/FIGURES.md, CONTEST.md, ART.md, BAR.md, TEAM.md, APP/AGENTS.md, and APP/collage/contract/{figure,paper,court,engine}.ts. Open at full size and study: handover/pictures/magcollage-phone.jpg and magcollage-desktop.png, handover/pictures/magcollage-a-phone.jpg and magcollage-b-phone.png (the approved look: bodies like halftone photographs with an inked outline), and PROJECT/art-src/bodies/proof.png (drawings that will NOT ship, they show the level of draughtsmanship you must beat with code). No image generation of any kind, no downloaded models or art, no tracing. Work on your own judgement: decide, write it down, go on, ask nothing. Follow TEAM.md exactly: one shared tree, only your own paths, commits by path, headless muted browsers through the slot queue, dev server already on http://localhost:3310.

THIS IS A CONTEST. Three people build this separately. You are A. You own APP/collage/figure-a/ and APP/app/collage/lab/figure-a/. Do not look into figure-b or figure-c. Deliver what CONTEST.md asks for, behind `createFigureFactory` from contract/figure.ts.

YOUR STARTING POINT: SCULPTURE. A true anatomical body made by code (cross-section lofts along the bones, or signed distance fields turned into a mesh by a script or at load), skinned to the rig, shaped by `Bones` (length, mass), with the uniform and shoes as real layers of cloth and leather over it. Then print it: render region, normal, depth and shade into small targets and turn them into flat colours, a confident ink line and a clean two- or three-tone shade that will become dots. If you find a better way, take it. The result counts.

WHAT SEPARATES GREAT FROM A MANNEQUIN
- Anatomy that is specific: collarbones, deltoids, biceps and triceps on the right sides, elbow, forearm wider than the wrist, pectorals under cloth, kneecap, the diamond of the calf, Achilles, hip and glute mass under the shorts. It changes with the pose: a raised arm lifts the shoulder and opens the armpit, a bent arm bunches.
- Big, expressive hands with four fingers and a thumb that spread, point, grip, palm a ball. Big shoes with soles, laces, tongues and a direction. No mittens, no boxes.
- Cloth that behaves: jerseys hang from the shoulders and pull across the chest, shorts swing, open and fold with the legs, hems have thickness. Folds follow tension. Simulated, sculpted or drawn, as you like, but different in every pose.
- An ink line with life: thick at overlaps and undersides, thin in light, broken here and there, plus a few inner lines that a good illustrator would add (knee, elbow, knuckles, folds) and none that they would not.
- Shade designed for print: clear shapes of light and shadow with the light from the upper left, cast shadows of shorts on thighs and arms on chest, never grey mush.
- Bodies from 63 inches and 136 pounds to 91 inches and 325 pounds that are obviously different people, with constant head size (court.ts: statureFor, HEAD_HEIGHT).
- A scissor cut with thick cream border and slightly straight snips that never cuts off a finger.

ORDER OF WORK
1. In the first 20 minutes: one body, one pose, on screen, however rough. The skeleton solver and the first moves arrive in APP/collage/moves about then (README there); until they do, bend a few rigs yourself.
2. Then the whole pipeline for one player to a level where you would sign it. Then the range of bodies. Then every pose. Then periods, shoes, gear, left-handers. Then cost: one print under 3 ms on this Mac and planned for under 8 ms on a mid-range phone, no hitches, survives a lost graphics context.
3. LOOP: capture, open the picture at full size, compare with the approved pictures and with real anatomy, name the three worst things, fix the worst, repeat. When polishing stops helping, change the method. Budget about 75 to 100 minutes to the contest sheets, and use the time: a mediocre body early is worth nothing.

FINISH with the sheets in PROJECT/captures/figure-contest/a/, a README.md in your folder on how it works and what each part costs, commits, and a short report: what is strongest, what is weakest, what you would do next, and what you wrote but did not see.
