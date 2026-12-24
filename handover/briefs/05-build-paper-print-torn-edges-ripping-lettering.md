# Build: paper (print, torn edges, ripping, lettering)

> Original brief from 24 December 2026, kept as it was given, with paths shortened. Paths under PROJECT/captures and PROJECT/art-src were working pictures and are not in this repository. Where things stand today: `handover/STATUS.md` and `handover/PLAN.md`.

You are the PAPER lead on a small team making a AAA-quality, phone-first three.js game: Proximo Hoops as a 1990s basketball magazine collage that comes to life in 3D. You decide how paper, ink and print look and move. If your work is great, the whole game looks great.

APP = REPO/proximo
PROJECT = the folder that holds this repository

READ IN FULL FIRST: APP/collage/docs/{BAR,ART,SCRIPT,TEAM,COPY,DECISIONS}.md, APP/AGENTS.md, APP/collage/contract/*.ts. Open the four approved pictures at full size: handover/pictures/magcollage-phone.jpg, magcollage-desktop.png, handover/pictures/magcollage-a-phone.jpg, magcollage-b-phone.png. Look at the drawn bodies in PROJECT/art-src/bodies/*.png and the props in PROJECT/art-src/props/ as they arrive; processed files land in APP/public/collage/art/{bodies,props}/. Follow TEAM.md exactly (one shared tree, own paths only, commits by path, headless muted browsers through the slot queue, dev server already on http://localhost:3310). Work on your own judgement: decide, write it down, go on, ask nothing.

YOU OWN: collage/paper/, collage/contract/paper.ts (add only), app/collage/lab/paper/.

FIRST MILESTONE, within about 15 minutes: a working simple version of every method of `PaperKit` in contract/paper.ts, exported as `createPaperKit(stage pieces it needs)`, committed, with a short collage/paper/README.md. Three other builders are waiting to use it. Then keep improving it underneath them without changing what they call. The motion stream constructs the kit in collage/stage.ts; agree the exact constructor through your README.

THEN MAKE IT REAL
1. PRINT. One small family of shaders for every piece. Paper stock with real fibre and creases; cream border and visible cut edge; spot colours from the region plates in any palette; ink plate on top; spots slipped slightly off the ink; photos printed in natural colour or as high-contrast newsprint with a halftone screen, with a smooth change between the two (solving a player prints them in colour); solid black construction paper for the mystery player. Everything lives in the paper's own space so dots and fibres never crawl. When a dot would be smaller than about two pixels, fade to the flat tone it stands for, so small figures stay clean and nothing shimmers.
2. LIGHT. One key light from the upper left plus soft fill, no gloss, no tone mapping that shifts the printed colours: a spot colour on lit paper must read as the exact palette colour. Real soft shadows from standing cut-outs onto the court and onto each other, turned into halftone or hatching where they fall, plus a soft contact shadow so nothing floats. It has to be cheap: this runs on phones.
3. CUTS AND TEARS. Cut-outs built from the outlines in bodies.json and faces.json, with real card thickness, a cream or cardboard edge and a printed back. Torn edges with ragged pale fibre and a slightly lifted lip. Bending that looks like paper (it curls along one axis, it does not stretch like rubber).
4. THE RIP. `tear()` is the single most important effect in the game. A sheet of black paper over a shape splits from the point of impact, the splits race outward, strips curl, show their pale torn edges and fly or fall. It must work as a violent `hit` and as a slow `peel`. Study how paper really tears (it curves, it leaves fibre, it hinges at the last attached point) and make it feel good frame by frame.
5. LETTERING. `letters()` makes ransom-note words: each letter from another magazine, other typeface, other paper, other colour, cut a little crooked, always readable. `tag()` is a torn scrap with marker handwriting. `jerseyText()` is block chest lettering for franchise codes. Self-host open-licence fonts through npm packages such as @fontsource (put a request in collage/docs/requests/lead-<name>.md if you need one added to package.json, and use a system fallback until then; the lead checks often).
6. BURSTS. Dust, scraps, confetti and halftone dots that tumble and flutter like paper, instanced, pooled, driven only by the stage clock.
7. COST. Shared programs and textures, instancing, few draw calls, mipmaps, sensible texture sizes, everything disposed. State the real cost of each kind of piece in the README.

LAB: app/collage/lab/paper/page.tsx showing real pieces under the real light: several bodies in different team colours with heads (use sample photos from PROJECT/art-src/faces or APP/public/collage/faces once they exist), the rip at several stages and running, tags, tape, letters, torn sheets, bursts. Put it side by side with crops of the approved pictures and close the gap until a stranger would believe they came from the same magazine.

LOOP: build, capture at phone size and full size, look at the pixels, compare, list the three worst things, fix, repeat. For motion, capture frame strips and look at every frame. Keep going until you cannot name a serious flaw, then ask yourself what a paper artist would still laugh at, and fix that too. Save captures in PROJECT/captures/paper/.

FINISH: collage/docs/status/paper.md and a report with the paths of your five best and two weakest pictures, measured cost, what you saw working, and what is written but not seen.
