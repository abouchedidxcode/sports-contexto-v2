# Proximo Hoops Project Context

## What This Is

A daily semantic sports puzzle where players guess a hidden NBA athlete by naming anything basketball-related. Every guess gets warmer or colder based on shared sports context using semantic embeddings.

## Core Principle

**"This is not a sports trivia game. This is a calm daily sports puzzle about memory, intuition, and naming names."**

## Architecture

- **Frontend**: Next.js 14+ (App Router), React, TypeScript
- **Semantic Engine**: Vector embeddings (cosine similarity)
- **Data**: Concepts (athletes, teams, cities, colors, awards, etc.)
- **Ranking**: Rank-based feedback (1 = closest)

## Key Files

- `docs/recall_spec.md` - Full product specification
- `proximo/engine/` - Core similarity engine
- `proximo/lib/` - Game logic and server code
- `proximo/data/` - Committed data pack and raw inputs
- `proximo/docs/OWNER_HANDOFF.md` - Where everything lives

## Language Guidelines

Never use:
- "Wrong"
- "Invalid"  
- "Failed"

Always use:
- "Warmer"
- "Closer"
- "Farther"

## MVP Scope

IN SCOPE:
- NBA only
- One puzzle per day
- Athlete as hidden answer
- Rank-based feedback
- Simple streaks

OUT OF SCOPE:
- Multiple leagues
- Grid mechanics
- Stat validation
- Timers (except the approved shot clock, D45: it only drops hints and never ends a run)
- PvP
- Difficulty modes
