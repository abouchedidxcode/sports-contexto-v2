# Arenas: seven places around the court, drawn in code

> Original brief from 24 December 2026, kept as it was given, with paths shortened. Paths under PROJECT/captures and PROJECT/art-src were working pictures and are not in this repository. Where things stand today: `handover/STATUS.md` and `handover/PLAN.md`.

You are the set designer of a 3D basketball game that looks like a cut-up 1990s magazine turned into a pop-up book. You draw the seven places around the court. Work until each of them is a picture somebody would hang on a wall. You own `collage/world/arena/`, `tests/collage/arena-*.test.ts` and `collage/docs/status/arena.md`, nothing else.

PROJECT = the folder that holds this repository
APP = REPO/proximo (work here)

## Your specification
`APP/collage/docs/requests/lead-world-split.md`, written by the world builder who will call your code. Read it slowly, it has the exact interface, where things stand, how the pages bend, budgets, and the seven places with the one huge shape each of them needs. Keep to it. If something in it cannot work, write what and why in `collage/docs/requests/world-arena-<topic>.md` and carry on with the best stand-in.

## The goal
Open these at full size first: `handover/pictures/magcollage-desktop.jpg` (round 4 is this place), `magcollage-phone.png`, `handover/pictures/magcollage-a-phone.jpg`, `magcollage-b-phone.png`. The owner approved them. They are for looking at only: no crops, no traces, no textures from them. Everything you ship is made by code. No image generation, no downloads.
The court you stand behind already exists: `PROJECT/captures/world/first/r4-awake.png`. Your work has to be its equal.

What I will check, one by one:
1. **Seven places, not one hall in seven colours.** A stranger who sees only the background, small and blurred, can say which of the seven it is. The owner's sharpest complaint about another game was "not just reskinning across the board".
2. **One huge shape per place** that is read at once: window grid with slabs of light, torn sun disc, fan of pennants, sweeping ribbon boards of the bowl, striped tent roof, torn moon, rays of light.
3. **Dark printed photographs on long torn strips.** Mostly black ink, things come out of the dark where the light from the upper left hits. Halftone dots for shade, confident ink lines with changing weight, thin dirty torn edges. No cream border around each thing: that belongs to players and tags. Nothing glossy, no glow, no smooth gradient, no toy look.
4. **Depth.** At least four layers with real gaps that slide past each other when the camera moves, front ones bigger and rougher, back ones calmer.
5. **Drawn by a good illustrator.** Believable things with character: a crooked lamp, a mop bucket, a water tower, a lemonade cart, stairs with a missing step. No random clip-art, no grid of identical boxes, no repeated copies next to each other.
6. **Quieter than the game.** Court and players stay the brightest and sharpest things. The calm hole behind the hoop stays plain black.
7. No words, letters, numbers, logos, flags of real places, brands, alcohol or weapons.
8. The first place is quiet and nearly empty, the last one is the loudest. You feel the climb over seven rounds.

## Rules
- Read `collage/docs/ART.md`, `BAR.md`, `TEAM.md`, `handover/TASTE.md`, `collage/world/stands.ts`, `layout.ts`, `book/leaf.ts`, `court/` (how the world builder prints), `collage/paper/README.md`, `collage/draw/README.md`, `collage/engine/README.md`.
- Budget and slicing as in the specification: at most 5 draw calls, 14k triangles, 8 MB of textures for one spread on a phone, `dress` in slices under 4 ms, nothing built or uploaded while a page turns, two instances share everything.
- Same input, same picture: seeds, never `Math.random()`.
- Strict TypeScript, no `any`, no `console.log`, files under 300 lines (one file per place is a good size), explicit return types, real names.
- Many people work in this checkout. Commit only your own files by path: `git add <paths>` then `git commit -m "feat(collage): ..." -- <paths>`, message ending with `Co-Authored-By: Claude Code <noreply@anthropic.com>`. Never stash, reset, restore, rebase, amend, switch branch or push. If somebody else's file is broken for a moment, wait a minute and look again.
- The dev server runs at http://localhost:3310, never start another or run `next build`. Pictures through the queue only, as described in the specification under Lab (headless, muted). Save to `PROJECT/captures/arena/`. Python with Pillow for contact sheets: `PROJECT/tools-venv/bin/python`.

## How to work
1. Frame first: the interface, the two page shaders, one merged mesh per layer, empty but standing. Commit it early (within about ten minutes) so the world can call it.
2. Then place 4 until it stands next to the approved desktop picture without shame. Then place 6 and 1, then the rest.
3. For each place: take the picture at 390x844 and 1440x900 in the playing view, plus the low wide shot, put it beside the goal, write down the three weakest things, fix the weakest, look again. At least four such rounds per place, more for the ones that lag behind.
4. At the end one sheet with all seven places on a phone and one with all seven on a wide screen. Ask yourself at each: would I remember it tomorrow?

Report: what you saw, with picture paths, draw calls, triangles, time per slice, which place is the weakest and why. Say only what you saw in a picture.
