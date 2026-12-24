# Start here

This is Proximo Hoops, version 2: the same daily game, played inside a 1990s basketball magazine that was cut up, taped back together and stood up in 3D. It is playable and unfinished. Everything needed to finish it is in this repository.

## See it in five minutes
You need Node 22 or newer.

```bash
cd proximo
npm ci
echo NEXT_PUBLIC_COLLAGE_SET=1 >> .env.local
npm run dev -- -p 3310
```

Open http://localhost:3310/collage. The current game is still at http://localhost:3310/.

**The heads will be blank paper at first.** The real player photos are not licensed, so they are not in this repository. Unzip the photo pack into `proximo/public/collage/faces/` if you were given one, or see "Photos" in [RUN.md](RUN.md).

## Hand it to your coding agent
Open this folder in the agent and paste:

> Read AGENTS.md, then everything it tells you to read first. Get the game running, look at it on a phone-sized window, and tell me in ten lines what works and what does not. Then start with step 1 of handover/PLAN.md.

More ready-made prompts, for one agent or a whole team, are in [PROMPTS.md](PROMPTS.md).

## Two branches
| Branch | What it is |
|---|---|
| `main` | The version that was played on 24 December 2026. Also tagged `played-2026-12-24`. |
| `next` | `main`, plus 15 later commits, plus everything the builders had open when work stopped. Type check, unit tests and production build pass. **Nobody has played this exact state from start to finish.** |

Finishing the game means looking at `next`, merging it, and going on from there.

## What is where
| File | What |
|---|---|
| [STATUS.md](STATUS.md) | What works, what does not, what was measured, what nobody checked |
| [PLAN.md](PLAN.md) | The work that is left, in order, with "done when" |
| [TEAM.md](TEAM.md) | Every agent: what they made, where they stopped, how to start them again |
| [PROCESS.md](PROCESS.md) | How this was made in two hours, and what went wrong |
| [TASTE.md](TASTE.md) | What the owner wants and does not want |
| [PROMPTS.md](PROMPTS.md) | Prompts to paste |
| [RUN.md](RUN.md) | Running, testing, filming, photos, GitHub jobs |
| `briefs/`, `critics/` | The original instructions, one file each |
| `pictures/` | The approved look. Open these before you change anything you can see |
| `../proximo/collage/docs/` | The design documents: bar, art, script, figures, words, decisions, journal |
| `../.claude/agents/mag-*.md` | The team as ready-to-use agents |
