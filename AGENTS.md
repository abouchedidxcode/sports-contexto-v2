# AGENTS.md

Instructions for any coding agent in this repository.

## What this is
Proximo Hoops, version 2. A daily "guess the NBA player" chain, played inside a 3D paper-collage magazine at `/collage`. The current site at `/` stays as it is. Your job is to help finish the magazine edition. It is playable; what is missing is listed in order.

## Read first, in this order
1. `handover/STATUS.md`: what works, what does not, what nobody checked
2. `handover/PLAN.md`: what to do next, with "done when"
3. `handover/TASTE.md`, and open the pictures in `handover/pictures/`
4. `proximo/collage/docs/BAR.md`, `ART.md`, `SCRIPT.md`
5. `proximo/AGENTS.md`: map and rules of the app
6. For your area: its file in `.claude/agents/mag-*.md`, the README in its folder, and `proximo/collage/contract/`

`handover/RUN.md` has every command. `handover/TEAM.md` and `PROCESS.md` are for whoever leads several agents.

## Never break
1. **Rules, points, timing of the shot clock, and every word on screen** are those of the current game (`proximo/collage/docs/COPY.md`). Add no text.
2. **The mystery player never reaches the browser before the solve or the pass.** Not in a reply, a file name, a photo request, a size or a pose. `lib/server/exampleChains.ts` holds answers: server only.
3. Never show "wrong", "invalid", "failed", "incorrect" or "game over".
4. The current site keeps working, unchanged.
5. Everything is made in code. No generated pictures, no downloaded art or recordings.
6. **Player photos are never committed or deployed.** No league, team, brand or player marks.
7. Do not deploy, publish or spend money without a clear yes from the person you work for.

## How to work
- Do one step of the plan at a time. Look at your result in the running game, at 390x844 and 1440x900, before you call it done. Say what you saw and what you did not check.
- Strict TypeScript, no `any`, no `console.log`, files under 300 lines, explicit return types.
- Before a commit: `npx tsc --noEmit -p .` and `npx vitest run` in `proximo/`.
- Test browsers are headless and muted.
- Keep `handover/STATUS.md` and `PLAN.md` true. Write big choices into `proximo/collage/docs/DECISIONS.md`.

## When documents disagree
For anything under `/collage` the edition's own documents win over the calm, neutral style in `CLAUDE.md` and `docs/`. `proximo/collage/docs/TEAM.md`, the status files and the requests were written while a dozen builders shared one folder. Read them as history: ports, times and "never push" belonged to that day. `PROJECT` in them means the folder above the repository.
