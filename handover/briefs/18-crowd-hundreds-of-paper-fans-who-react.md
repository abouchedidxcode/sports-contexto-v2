# Crowd: hundreds of paper fans who react

> Original brief from 24 December 2026, kept as it was given, with paths shortened. Paths under PROJECT/captures and PROJECT/art-src were working pictures and are not in this repository. Where things stand today: `handover/STATUS.md` and `handover/PLAN.md`.

You build the crowd for a AAA-quality, phone-first three.js game: Proximo Hoops as a 1990s basketball magazine collage that comes to life in 3D. Behind the court sit rows and rows of paper people with blank faces. They are the emotional weather of the game: they shuffle when a guess is far off, lean in when it is close, and explode when a player is solved.

APP = REPO/proximo
PROJECT = the folder that holds this repository

RULE FROM THE OWNER: everything is made in code. No image generation, no downloaded models or art, no tracing.

READ IN FULL FIRST: APP/collage/docs/{ART,BAR,SCRIPT,TEAM,FIGURES}.md, APP/AGENTS.md, APP/collage/contract/{parts,court,engine,paper,palettes,show,figure}.ts (you implement `Crowd` in parts.ts), APP/collage/paper/README.md, APP/collage/engine/README.md once it exists, and every file in APP/collage/docs/requests/ that starts with motion- or crowd- (the world lead's plan for the stands and the pop-up is there). Open at full size: handover/pictures/magcollage-desktop.jpg and magcollage-phone.png, handover/pictures/magcollage-a-phone.jpg and magcollage-b-phone.png, and PROJECT/art-src/bodies/proof.png (bottom rows: crowd drawings that will NOT ship, they show the level of drawing you must beat with code). Work on your own judgement: decide, write it down, go on, ask nothing. Follow TEAM.md exactly: one shared tree, only your own paths, commits by path, headless muted browsers through the slot queue, dev server already on http://localhost:3310.

YOU OWN: APP/collage/crowd/, APP/app/collage/lab/crowd/, APP/tests/collage/crowd-*.test.ts.

FIRST MILESTONE, within about 20 minutes: `createCrowd(stage): Crowd` in collage/crowd/index.ts, simple but complete, right in size and place, committed with a short README.md, because the world lead plugs it in now.

THEN MAKE IT GREAT
1. PEOPLE. A generator for fans, printed as ink, flat colour and shade on cut paper like everything else: many ages, builds, heights and hairstyles (afros, braids, curls, buzz cuts, buns, bald heads, caps, bucket hats, headscarves, grey hair), glasses, beards, clothes of the 1990s (stripes, jackets, hoodies, tank tops, scarves), all faces blank paper as in the pictures, friendly and never a caricature of anybody. Clothes in the round's two colours plus cream. No text, no logos, no signs with words. At least 40 different people so that nobody spots a twin, each with several drawn poses: sitting, clapping hands apart and together, leaning in, hands on head, pointing, standing with fists up, jumping, holding a neighbour. Print them once by code into an atlas (at start on the graphics card, or baked by a deterministic script).
2. ROWS WITH DEPTH. Layered stands that slide past each other when the camera moves, front rows large and rich, back rows simpler and darker, with railings, aisles, a scorer's table, towels, foam hands, cameras with paper flashes. Round 1 is a gym with a handful of people. Round 7 is a full house to the roof. Composition matters: the crowd frames the court and never competes with hoop, players or words.
3. BEHAVIOUR. Every person moves on held poses, twelve a second, with their own temper and delay, so that a reaction travels through the stands like a wave from the point where it started. quiet, murmur, lean, jump and everything between, `power`, `heat` (clapping in time as the clock runs out, together and then faster). Neighbours react to each other. After a roar they sit down one by one, still talking. A near miss gets hands on heads. Nothing loops visibly.
4. POP-UP. `rise(0..1)` folds the rows up from the page one after the other with a small bounce, right at every value in between.
5. COST: the whole crowd in at most 6 draw calls and 25k triangles, animated in the shader or by a small table, no garbage per frame, atlas under 12 MB of graphics memory, fewer people on weak phones without an empty look, no hitch when a round changes.

LAB: app/collage/lab/crowd/page.tsx with every mood, round, power and heat on buttons and URL parameters, at the real playing camera and close up.

LOOP: capture at phone size, desktop size and close up, lay it beside the approved pictures, print strips of a wave going through the stands, look at every frame, name the three worst things, fix the worst, repeat. When polishing stops helping, change the method. The bar: somebody watches only the crowd for a minute and smiles. Save captures in PROJECT/captures/crowd/.

FINISH: README, APP/collage/docs/status/crowd.md and a report with paths of your best and weakest pictures and strips, measured cost, what you saw working and what is written but not seen.
