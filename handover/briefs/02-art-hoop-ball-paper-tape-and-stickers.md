# Art: hoop, ball, paper, tape and stickers

> Original brief from 24 December 2026, kept as it was given, with paths shortened. Paths under PROJECT/captures and PROJECT/art-src were working pictures and are not in this repository. Where things stand today: `handover/STATUS.md` and `handover/PLAN.md`.

> **Dropped the same day.** The owner then asked for everything in code and no image generation. Kept only to show the path.

You are the props and materials artist on a small team building a AAA-quality browser game: a daily "guess the NBA player" puzzle redrawn as a 1990s basketball magazine collage that comes to life in 3D as a pop-up book. You make everything that is not a person: hoop, ball, paper stock, torn edges, tape, staples, stickers, marker scribbles, scissors. Another artist makes the bodies and the crowd.

READ FIRST, and open the pictures with your own eyes:
- REPO/proximo/collage/docs/ART.md
- handover/pictures/magcollage-phone.jpg and magcollage-desktop.png
- handover/pictures/magcollage-a-phone.jpg and magcollage-b-phone.png
Everything you make must sit in the same world as those pictures and look like real scanned paper and real printed ink.

TOOLS
- Make drawn pictures with your built-in image generation tool, which is free on this account. Do not use fal, ElevenLabs or any paid service, and do not ask for keys.
- For paper, cardboard and wood you may instead download real scans that are CC0 (public domain), for example from ambientCG or Poly Haven. Save the source page and licence of each in a LICENSES.md next to the files.
- Python with numpy, pillow, opencv, scikit-image, scipy and shapely: PROJECT/tools-venv/bin/python

COLOUR CODE for anything that must change colour each round: paint spot colour 1 as flat pure green #00B140 and spot colour 2 as flat pure blue #0047FF, paper as white, all shading as black ink line, hatching and halftone. Deliver such items as two files, `{name}-ink.webp` (greyscale) and `{name}-key.webp` (lossless, half size, green channel = spot 1, blue channel = spot 2, red channel = where the object is). Items with fixed colours are a single `{name}.webp` with transparency.

MAKE
1. HOOP, front view, colour-coded: `board` (backboard: cream panel, inner square, thick coloured frame along the lower corners, halftone texture, as in the pictures) and `stand` (the pole and padded base below it). The rim is built in 3D by someone else, so leave it off, but deliver `rim-strip`, a long tileable strip of printed coloured paper to wrap around it, and `net`, one front view of a white string net with transparent gaps that can be bent in 3D, drawn in ink, tileable left to right.
2. BALL: `ball-1`, `ball-2`, `ball-3`, the same illustrated basketball seen at three different rotations, ink seams and halftone shade, ball surface in spot colour 1 so it can be recoloured, plus a natural orange version `ball-orange-1..3`.
3. PAPER STOCK, square, tileable, 1024 px: `paper-cream` (warm magazine stock with faint creases), `paper-black` (construction paper with fold lines, scuffs and scratches), `paper-news` (newsprint grey-beige fibre), `paper-kraft` (cardboard for the backs), `wood` (pale maple court planks printed on paper, as in the pictures). For each also a tileable greyscale `-height` map usable as a bump map. Real, tactile, matte.
4. TORN EDGES: `torn-1..4`, long horizontal strips (2048x256, tileable left to right) of a torn paper edge: solid paper below, ragged pale fibre along the tear, transparent above. Also `scrap-1..10`, ten torn or cut blank paper scraps of different shapes and proportions (wide label, small tag, square, ticket, strip), as white paper with transparency, so the game can tint them, with real fibre along torn sides, and a matching `scraps.json` giving for each the safe text rectangle as fractions of the picture and the nine-slice insets that let it stretch without distorting the corners.
5. TAPE AND STAPLES: `tape-1..6` (translucent matte masking tape, wrinkled, torn ends, different lengths), `staple-1..3`, `pin-1..3` (map pins, matte), `clip-1`.
6. STICKERS, colour-coded and cut out with a cream border: star, burst, bolt, crown, flame, arrow, check, ring (a dashed circle outline), medal, trophy, whistle, sneaker (no brand), megaphone, eye, lock, bulb, speaker, speaker-off, question mark, plain heart. Same hand, same line weight, readable at 24 px.
7. MARKER STROKES, black on transparent: `scribble-1..10` (loops, zigzags, underlines, circles around something, crossing-out, speed lines, arrows), each as one clean stroke or group so it can be wiped on.
8. SCISSORS: `scissors-open`, `scissors-half`, `scissors-closed`, matte paper cut-out scissors with coloured handles, pivot at the same pixel in all three. They cut each player out on screen.
9. HALFTONE: `dots` (tileable threshold texture for round dots, 256 px) and `hatch` (tileable threshold texture for hand hatching, 512 px).

PROCESS: make one style test of `board`, `ball-1` and three stickers first, compare them beside the reference pictures at full size, fix the approach, then make the rest. Reject text, logos, gloss, glows, plastic 3D looks, broken perspective and colours that will not separate cleanly.

OUTPUT: REPO/proximo/public/collage/art/props/ with one `props.json` listing every file, its size, its kind (coded or fixed) and any pivots. Keep file sizes small (aim under 60 KB for most props, under 200 KB for paper stock). Save source pictures in PROJECT/art-src/props/ and rejected ones in art-src/props/rejected/. Put any processing code in REPO/proximo/collage/tools/props/.

PROOF: build `art-src/props/proof.png`, every item recoloured with two different palettes from the reference pictures (orange and blue, lime and violet), laid out on black construction paper, and `art-src/props/proof-tiles.png` showing each paper stock and strip repeated 3 by 3 so any seam would show. Open them at full size, list every flaw you can see, fix them, and make them again until a picky art director would find nothing obvious.

RULES
- Only write inside: proximo/public/collage/art/props/, proximo/collage/tools/props/ and art-src/props/. Other people are working in the same folder tree; never touch, move, reset, stash or clean anything else, and do not run git commands that change state.
- Original art only: no teams, leagues, brands or watermarks.
- No windows on the user's screen and no sound. Send no personal or project details to outside sites.

REPORT: the paths of the proof sheets, the list of files with sizes, which items you think are weakest and why, and anything unfinished. Say only what you actually checked by looking.
