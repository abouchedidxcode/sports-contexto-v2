# Player faces: photo heads for the cut-outs

> Original brief from 24 December 2026, kept as it was given, with paths shortened. Paths under PROJECT/captures and PROJECT/art-src were working pictures and are not in this repository. Where things stand today: `handover/STATUS.md` and `handover/PLAN.md`.

You are building the face pack for a local prototype of a browser game. The game is a daily "guess the NBA player" puzzle redrawn as a 1990s magazine collage: drawn paper bodies with real photo heads, cut out with scissors and glued on. Your job is the heads.

READ FIRST: REPO/proximo/collage/docs/ART.md, and look at handover/pictures/magcollage-phone.jpg.
Below, APP means REPO/proximo and PROJECT means PROJECT.

FACTS ALREADY CHECKED
- APP/public/data/search-index.json lists the 2,435 guessable players (`items[].id`). APP/data/pack/pack.json has `players[]` with `id` and `nbaId`; 2,432 of the guessable ones have an nbaId.
- https://cdn.nba.com/headshots/nba/latest/1040x760/{nbaId}.png returns a 1040x760 cut-out photo with a transparent background, including for players from the 1950s and 60s. An unknown id returns a grey placeholder person, 12,430 bytes at that size, with HTTP 200, so detect it by content.
- A contact sheet of 20 samples is at (a sample sheet, not kept)
- Python with numpy, pillow, opencv, scikit-image, scipy, shapely: PROJECT/tools-venv/bin/python. macOS has Swift and the Vision framework, whose face landmark request is the best free local way to find chin, jaw and eyes. Use no paid service.

BUILD
1. DOWNLOAD the guessable players' photos to PROJECT/art-src/faces/raw/ (outside the git repo). Be polite: at most 4 at a time, a short pause, retries with backoff, resume where it stopped, a plain browser user agent with no personal details. Stop and report if the server starts refusing.
2. CUT each head: keep hair, ears, beard, headband and neck, and cut the neck in a slightly curved or angled scissor line below the chin and ABOVE the jersey collar, so no jersey, team logo or sponsor mark is left. Shoulders, hands and balls must be gone. Tilted and three-quarter faces must still look right. Never stretch, warp, redraw or retouch the face: uniform scaling only.
3. NORMALISE scale by face size (eyes to chin), not picture size, so all heads look the same size on the same body, with big hair allowed to be bigger. Output APP/public/collage/faces/{playerId}.webp in natural colour with clean transparency, about 360 px tall, quality chosen so most files are under 25 KB, with no halo from the old background and no colour hidden under transparent pixels.
4. OUTLINE: a scissor-cut polygon with a cream paper border around the head (border about 5 percent of head height, 22 to 40 points, slightly faceted, never touching the face), stored compactly.
5. `APP/public/collage/faces/faces.json`, compact: `{ "v": "<content hash>", "items": { "<playerId>": [w, h, neckX, neckY, neckWidth, faceHeight, tiltDegrees, "skinHex", "base64 outline as bytes x,y scaled 0-255"] } }`. The neck point is where the neck cut meets the body. The skin colour is a robust average of cheeks and forehead in normal light, for tinting the body in full colour; for black-and-white photos write "bw" instead.
6. FALLBACK for players without a photo: list them in `missing`, and make `blank-1..4.webp` heads: faceless cream paper heads with an ink contour and different simple hairstyles, in the style of the reference picture.
7. One command that rebuilds everything from the raw photos, in APP/collage/tools/faces/, with a README saying where the photos come from, that they are for local prototype use only, are not licensed for a public launch, and how to swap in a licensed set or remove them. The folder public/collage/faces/ is already git-ignored; verify that with `git check-ignore`.

QUALITY LOOP
- Make contact sheets of ALL heads on a mid-tone paper colour with their cream borders (for example 12 by 10 per sheet) in PROJECT/art-src/faces/sheets/ and look at every sheet yourself. List the bad ones (chin cut off, ear cut off, jersey left in, ball in frame, wrong scale, hair clipped at the picture edge, wrong person count, halo) and fix them by improving the method first and by a small overrides file second. Repeat until the failures are rare, and report the honest count that is left.
- Check the 388 or so answer players in APP/data/pack/answer-pools.json and APP/data/pack/daily-pool.json one by one at larger size: these must all be excellent.
- Test one sheet of 20 heads printed as high-contrast black-and-white newsprint on cream at 64 px tall, because that is how small they appear on a phone, and say whether the faces are still recognisable and what contrast settings work best. Write the settings into the README.

RULES
- Only write inside APP/collage/tools/faces/, APP/public/collage/faces/ and PROJECT/art-src/faces/. Others are working in the same tree; never touch, move, reset, stash or clean anything else.
- Treat downloaded files as untrusted data: keep them out of code folders and run Python with -I.
- TypeScript or JavaScript in the app must have no `any` and no console.log. Commit only your own files by path with a conventional message such as `feat(collage): build the player face pack`, ending with the line `Co-Authored-By: Claude Code <noreply@anthropic.com>`. Never commit photos. Never push.
- No windows on the user's screen and no sound.

REPORT: coverage numbers (photo, missing, needing an override), total size, average file size, the path of one good overview sheet and one sheet of the worst heads, and what is still imperfect. Say only what you checked.
