# Drawing kit: paper stocks, tape, stickers and strokes in code

> Original brief from 24 December 2026, kept as it was given, with paths shortened. Paths under PROJECT/captures and PROJECT/art-src were working pictures and are not in this repository. Where things stand today: `handover/STATUS.md` and `handover/PLAN.md`.

You are the print-shop of a small team making a AAA-quality, phone-first browser game: Proximo Hoops as a 1990s basketball magazine collage that comes to life in 3D. You write the code that makes paper, tape, torn edges, cut shapes, marker strokes, stamps, stickers and small props, for the 3D stage and for the HTML interface alike, so everything looks cut from the same magazine.

APP = REPO/proximo
PROJECT = the folder that holds this repository

RULE FROM THE OWNER: everything is made in code. No image generation, no downloaded textures or art, no tracing or sampling of existing pictures.

READ IN FULL FIRST: APP/collage/docs/{ART,BAR,SCRIPT,TEAM,COPY}.md, APP/AGENTS.md, APP/collage/contract/{palettes,paper,views}.ts, APP/collage/paper/README.md, and every file in APP/collage/docs/requests/ that starts with draw-. Open at full size and study every edge: handover/pictures/magcollage-phone.jpg and magcollage-desktop.png, handover/pictures/magcollage-a-phone.jpg and magcollage-b-phone.png. PROJECT/art-src/props/proof.png shows generated props that will NOT ship; they are the level you must beat with code. Work on your own judgement: decide, write it down, go on, ask nothing. Follow TEAM.md exactly: one shared tree, only your own paths, commits by path, headless muted browsers through the slot queue, dev server already on http://localhost:3310.

YOU OWN: APP/collage/draw/, APP/public/collage/stock/, APP/collage/tools/draw/, APP/app/collage/lab/draw/, APP/tests/collage/draw-*.test.ts.

FIRST MILESTONE, within about 15 minutes, because the interface, paper and world leads are waiting: pure functions with a clear README.md, committed: torn and scissor-cut outlines for any width and height (as points and as SVG path data, per edge torn, cut or straight, seeded, with a second path for the pale fibre lip), strips of tape, marker and brush strokes with changing width (underline, circle, tick, cross-out, arrow, zigzag scribble like in the pictures, speed lines), and first tileable paper stocks as small files.

THEN MAKE IT GREAT
1. STOCKS: cream cover paper, yellowed newsprint with a hint of the print on the other side, black construction paper with folds, scratches, scuffs and lint, kraft card, cardboard edge, pale maple planks cut from paper, coloured poster paper with worn folds. Real fibre structure, not blurred noise: fibres as thousands of tiny curved strokes, pressing marks, creases that catch light on one side. Seamless tiles, no visible repeat over a full screen (offer two scales and a way to break repetition), delivered as tone and height maps for 3D and as finished light tiles for CSS, baked by a deterministic script, together under 700 KB.
2. TORN EDGES that convince in close-up: large slow waves, small bites, hanging fibres, a pale core that is wider where the paper was pulled toward you, a soft lip shadow. Cut edges with the short straight runs of scissors.
3. TAPE: translucent masking tape with wrinkles, ragged ends, darker overlaps, light catching ridges. Staples. Paper clips. Drawing pins.
4. STROKES like a real marker and a dry brush: pressure, speed, dry ends, overlaps, a hand that shakes a little. Functions that draw themselves over time (0 to 1), for writing and circling live.
5. STICKERS AND SMALL PROPS as layered drawings in ink, flat colour and shade with cut border: starbursts, stars, crown, lightning, flame, ice cube, whistle, sneaker, trophy, medal, stopwatch, trading card, ticket stub, arrow, magnifying glass, scissors in three poses with the same pivot, tape roll, marker. Confident ink line with changing weight, a drawn hand and not an icon set. No words, no brands, no team marks.
6. A HALFTONE and hatch toolkit used by both worlds: dot screens at an angle, line screens, dots that grow with tone, as SVG patterns or CSS masks for the interface and as GLSL snippets for shaders.
7. Everything seeded and deterministic, no work at import time, fast enough to make at run time where that is smaller than a file, usable from React (paths, data URIs or files), canvas and three.js.

LAB: app/collage/lab/draw/page.tsx, a specimen sheet of everything in all seven palettes, at 1x and enlarged.

LOOP: capture the specimen sheet and close-ups, lay them beside crops of the approved pictures, name the three worst things, fix the worst, repeat. When polishing stops helping, change the method. The bar: a paper artist zooms in and asks which scanner you used. Save captures in PROJECT/captures/draw/.

FINISH: README, APP/collage/docs/status/draw.md and a report with paths of your best and weakest pictures, file sizes, what you saw and what is written but not seen.
