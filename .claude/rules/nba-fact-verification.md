# NBA Fact Verification

## The rule

Claude's knowledge of current NBA rosters, trades, and player-team associations has a training cutoff and is **not reliable for recent transactions**. Historical facts (a player's career decades ago) are generally safe. Anything about an active player's *current or most recent* team is not.

**Before flagging a player-team-season association in the data as wrong, incorrect, a "phantom entry," or a defect: verify against the project's own ground-truth sources first, not against your own knowledge.**

Ground-truth sources, in order of authority:
1. `proximo/data/raw/ledger.json` — the roster ledger (player, team, season rows), frozen from the legacy `player-season-team.json` mapping.
2. `metadata.team_history` on the athlete concept itself — check the **full array**, not a truncated printout. A truncated `json.dumps(...)[:N]` slice has repeatedly caused real entries to be missed (see incident below).
3. Ask the user. They have current information Claude's training data does not.

Only after checking these — and finding a genuine contradiction between them, or between the data and a source the user confirms — is it reasonable to call something a defect.

## Why

**Incident, 2026-08-18:** Kevin Durant's `metadata.teams` listed `"Rockets"` as his first entry. This was flagged in a published status report as "a stray entry... a data defect... flagged, not investigated" — based entirely on the claim not matching Claude's own knowledge of Durant's career. The user corrected it: Durant was traded to Houston that season. On re-checking, `metadata.team_history` already had the fully correct entry — `{"team": "Houston Rockets", "start": 2025, "end": 2025}` — sitting past the point where an earlier `[:250]`-truncated printout had cut off. The data was right. The verification was wrong, twice over: once for trusting stale knowledge over the data, once for not reading the full field before concluding it was absent.

## How to apply

- When auditing player data and something looks wrong, check it against the roster ledger or the full (untruncated) `team_history` array before writing it up as a finding.
- When printing/inspecting JSON fields for verification purposes, avoid truncating slices (`[:250]`, `.head()`, etc.) on fields that might contain the answer past the cutoff — print the full field, or explicitly check its length first.
- If a genuine discrepancy is found and the player is currently active or was active within the last ~2 seasons, say so with appropriate uncertainty ("this may reflect a trade after my training cutoff — confirm before treating as a bug") rather than asserting it as fact.
- This applies to any agent or session working in this repo, not just interactive chat — it governs any pass that touches `metadata.teams`, `team_history`, or player-facing content.
