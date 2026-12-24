@AGENTS.md

> Working on version 2, the magazine edition at `/collage`? Then `AGENTS.md` above comes first. The rules below are those of the current game. For its look and tone they do not apply to the magazine edition; for code quality, tests and data they do.

# Claude Code Project Rules for Proximo Hoops

This file contains project-level rules that Claude should ALWAYS follow when working on Proximo Hoops.

## Project Identity

**Proximo Hoops** - A daily semantic sports puzzle where players guess a hidden NBA athlete by naming anything basketball-related. Every guess gets warmer or colder based on shared sports context using semantic embeddings.

**Core Principle**: "This is not a sports trivia game. This is a calm daily sports puzzle about memory, intuition, and naming names."

## Before Starting Any Task

1. Review `docs/recall_spec.md` for product principles
2. Check `.claude/` directory for relevant skills and rules
3. Understand if this affects semantic engine (check `.claude/rules/semantic-engine.md`)
4. The app lives in `proximo/` (see `proximo/docs/OWNER_HANDOFF.md`). The old `nba-contexto/` app was removed from the working tree and is preserved on the `archive/legacy-layout` branch. Run all npm commands from `proximo/`.

## Language Guidelines (NEVER VIOLATE)

### ✅ Always Use
- "Warmer"
- "Closer"
- "Farther"
- "Getting closer"

### ❌ Never Use
- "Wrong"
- "Invalid"
- "Failed"
- "Incorrect"

## Code Quality Rules

### TypeScript
- No `any` types - use proper typing
- Strict mode enabled
- All functions must have return types
- All parameters must be typed

### React/Next.js
- Functional components only
- Use App Router (not Pages Router)
- Client components need 'use client' directive
- Keep components < 200 lines

### File Organization
- Max file size: 300 lines
- One component per file
- Tests in `proximo/tests/` (unit, vitest) and `proximo/e2e/` (Playwright)
- Business logic in `proximo/lib` and `proximo/engine`

### Forbidden
- No console.log in production code
- No commented-out code blocks
- No unused imports
- No emojis in code (only in comments/docs)
- No single-letter variables (except i, j in loops)

## Testing Requirements

- All new features MUST have tests
- Run tests before committing
- Aim for 80%+ coverage
- Golden set tests must always pass

## Semantic Engine Rules

The shipped engine (`proximo/engine/`) is an explainable, pre-computed similarity engine rather than a sentence-embedding model; read "embedding" below as "pre-computed similarity data in the pack" (see `.claude/rules/semantic-engine.md`).

### Core Principles
- Everything exists in one shared embedding space
- Pre-compute all embeddings (no real-time)
- Consistency of canonical text matters more than volume
- Ranks feel better than raw similarity scores

### Data Quality
- No duplicate concepts
- All concepts must have canonical text (> 50 chars)
- All concepts must have embeddings
- Check `proximo/docs/DATA_FRESHNESS.md` after data changes

## Git Workflow

### Commits
Use conventional commits:
- `feat(scope): description` - New feature
- `fix(scope): description` - Bug fix
- `docs(scope): description` - Documentation
- `test(scope): description` - Tests
- `refactor(scope): description` - Refactoring

### Before Committing
1. Run tests (from `proximo/`): `npm test`
2. Run typecheck: `npm run lint` (runs `tsc --noEmit`)
3. Build check: `npm run build`
4. Remove console.log
5. Remove commented code

## Development Workflow

### Starting Work
```bash
# Use tmux for long-running processes
tmux new -s nba-dev
cd proximo
npm run dev
```

### Testing
```bash
# Quick tests
/quick-test

# Full test suite
/test-workflow

# Engine and pack validation
/embedding-check
```

### Data Updates
```bash
# Always use the pipeline
/data-pipeline

# Validate after (from proximo/)
npm run data:validate
```

## MVP Scope (DO NOT EXPAND)

### ✅ In Scope
- NBA only
- One puzzle per day
- Athlete as hidden answer
- Rank-based feedback
- Simple streaks
- Concepts: athlete, team, city, color, award, position, college, era

### ❌ Out of Scope
- Multiple leagues
- Grid mechanics
- Stat validation
- Timers (except the approved shot clock, D45: it only drops hints and never ends a run)
- PvP
- Difficulty modes
- Archives (at launch)

## UX Principles

### Visual Tone
- Neutral colors
- No flashing animations
- No countdown timers that end or punish anything (the shot clock, D45, is a quiet bar that only hands out hints)
- Calm typography
- Puzzle aesthetic (NOT sports app)

### Accessibility
- Semantic HTML
- ARIA labels
- Keyboard navigation
- Focus management

## Performance

### Context Window Management
- Keep < 10 MCPs enabled
- Monitor with `/statusline`
- Use `/compact` when context < 30%
- Disable unused plugins

### Code Performance
- Memoize expensive calculations
- Lazy load heavy components
- Optimize images
- Pre-compute what you can

## When in Doubt

1. Check `docs/recall_spec.md`
2. Check `.claude/rules/` directory
3. Ask user for clarification
4. Prefer conservative approach

## Quick Reference Commands

- `/test-workflow` - Full test suite
- `/refactor-clean` - Clean up code
- `/embedding-check` - Validate the similarity engine and data pack
- `/data-pipeline` - Run data pipeline
- `/quick-test` - Fast unit tests
- `/build-check` - Verify build
- `/dev-server` - Start dev server

## Key Files to Understand

- `proximo/engine/similarity.ts` - Semantic similarity engine
- `proximo/engine/gauntlet.ts`, `chain.ts`, `schedule.ts` - Daily puzzle logic
- `proximo/lib/server/` - Server-side game state
- `proximo/pipeline/` - Data build, validation, freshness
- `proximo/data/` - Committed data pack and raw inputs
- `docs/recall_spec.md` - Product spec

## Remember

This is a **calm daily sports puzzle about memory, intuition, and naming names**. Every decision should support that core experience.
