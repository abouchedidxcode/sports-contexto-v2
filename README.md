# Proximo Hoops, version 2

The daily NBA mystery-player game, played inside a 1990s basketball magazine that stands up in 3D. Playable and unfinished.

![The approved look](handover/pictures/magcollage-desktop.jpg)

*The approved concept picture, not a screenshot.*

- **People:** start at [handover/README.md](handover/README.md).
- **Coding agents:** start at [AGENTS.md](AGENTS.md).

```bash
cd proximo
npm ci
echo NEXT_PUBLIC_COLLAGE_SET=1 >> .env.local
npm run dev -- -p 3310        # http://localhost:3310/collage
```

The new edition is in `proximo/collage`. The current site is still here, unchanged, and is described below. This repository is a separate copy of `crock33/sports-contexto`, and nothing here is connected to the live site.

---

# The current game

A daily NBA mystery-player puzzle. Guess any player; every guess returns a proximity rank (1 = the mystery player) and the basketball reasons behind it (teammates, rookie class, college, country, family, shared honors). Calm by design: no wrong answers, only warmer and colder.

## Where things live

| Path | What |
|---|---|
| `proximo/` | The app (Next.js App Router, TypeScript): `app/`, `components/`, `engine/` (similarity), `lib/`, `pipeline/` (data build, validation, freshness), `data/` (committed data pack and raw inputs), `tests/`, `e2e/`, `docs/` |
| `proximo/docs/OWNER_HANDOFF.md` | Start here: what is built, what needs the owner |
| `proximo/docs/LAUNCH_RUNBOOK.md` | Deploy and launch steps, safe-fix procedure |
| `proximo/docs/DATA_FRESHNESS.md` | How the data stays current, and what to do when a check is blocked |
| `docs/` | Product spec (`recall_spec.md`), roadmap, and the rebuild, phase 2 and phase 3 review trail |
| `docs/STRIP_AUDIT.md` | Why each legacy path was removed |
| `.github/workflows-off/` (parked here, see `handover/RUN.md`) | `ci.yml` (typecheck, tests, engine eval, build), `seo-audit.yml`, `schedule-health.yml`, `data-freshness.yml` |
| `.claude/` | Rules, agents, skills and commands for Claude Code sessions |

Vercel builds from the `proximo` root directory. It needs `PROXIMO_SECRET` (16+ characters) and `PROXIMO_EPOCH` (a Monday, `YYYY-MM-DD`, puzzle #1).

## Run and test

```bash
cd proximo
npm ci
npm run dev            # http://localhost:3000
npx tsc --noEmit -p .  # typecheck
npx vitest run         # unit, data and server tests
npm run engine:eval    # engine evaluation gates
npm run test:e2e       # Playwright browser tests (needs a build)
npm run data:build     # regenerate data/pack and public/data (deterministic)
npm run data:validate  # data validation report
npm run data:fingerprint
```

## History

This repository grew out of an older word-association game (`nba-contexto/`) with many scripts, reports and scheduled enrichment jobs. That layout was removed; the complete pre-strip state is preserved on the `archive/legacy-layout` branch of the original repository.

License: see `LICENSE`. Security reports: see `SECURITY.md`.
