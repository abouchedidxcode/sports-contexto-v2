# Multi-Agent Orchestration Workflow

Formalized 2026-08-12. Governs how the main Claude Code session (the **orchestrator**) coordinates the persistent specialized subagents defined in `.claude/agents/` for parallel work on this repo.

## Roles

| Role | File | Charter |
|---|---|---|
| Implementation Agent | `.claude/agents/implementation-agent.md` | Tightly scoped coding tasks. Writes/updates tests. Runs lint/typecheck/tests for changed files. No unrelated refactors, no product decisions. |
| QA / Regression Agent | `.claude/agents/qa-regression-agent.md` | Independent behavior review. Designs/runs regression + golden-set tests. Checks against `docs/ROADMAP.md` and shipped behavior. Does not modify production logic unless explicitly assigned. |
| Data / Research Agent | `.claude/agents/data-research-agent.md` | Investigates datasets, source gaps, validation, data quality. Proposes schemas/sourcing. Must not introduce a new external dataset or alter production scoring without approval. |
| SEO / Accessibility Agent | `.claude/agents/seo-accessibility-agent.md` | Crawlability, metadata, structured data, accessibility, links, image SEO, related audits. |
| Documentation / Product Agent | `.claude/agents/documentation-product-agent.md` | Maintains `docs/ROADMAP.md`, specs, decision logs, task status, implementation notes. Surfaces roadmap/shipped-behavior conflicts. Does not silently resolve product/scoring decisions. |
| Reviewer Agent | `.claude/agents/reviewer-agent.md` | Independent final review before any proposed merge. Compares diff against original assignment. Looks for regressions, unintended changes, stale assumptions, missing tests, merge risk. Read-only — reports, does not fix. |

## Worktree rules

- Use an isolated git worktree per agent doing coding/file-writing work.
- **Before launching ANY worktree**: verify the intended parent branch and the exact current HEAD SHA, and print both to the user.
- Every new worktree branches from that exact SHA unless the user explicitly states otherwise.
- **Never trust an existing worktree's base without checking it.** Worktrees can silently branch from a stale ref instead of current HEAD — this happened during the Sprint 1 T-120/T-121/ContextSignals.md fan-out (2026-08-12), where all three worktrees branched 2+ commits behind the just-made checkpoint. Verify with `git merge-base <target-branch> <agent-branch>` before treating a branch as current.
- Bake a self-check into every agent's prompt: run `git rev-parse HEAD` at the start of the task and confirm it matches the assigned base SHA; stop and report if it doesn't.
- Avoid assigning overlapping production files to multiple Implementation Agents running concurrently, unless one is explicitly review-only.
- **Do not merge agent branches automatically.**
- Before any merge: re-verify the branch's actual base. If stale, do not raw-merge it — either rebase safely, or extract and apply only the intended isolated file-level diff by hand (the pattern used for the T-120/T-121 merge: `git diff` scoped to the specific touched files, verify the pre-image matches the target branch, then apply directly).

## Reporting format

Every agent reports, on completion:
- Task
- Status
- Files changed
- Tests/checks run
- Key findings
- Unresolved decisions
- Branch/worktree
- Base SHA

## Approval gate

The following always require explicit user sign-off before proceeding — no agent decides these on its own:
- Product/scoring decisions
- Destructive actions
- External submissions
- New external datasets
- Major architecture changes
- Substantial changes to existing ranking behavior

## Review step

Before the orchestrator proposes any merge, the **Reviewer Agent** independently inspects the candidate diff against the original assignment. The orchestrator then presents a merge plan to the user; nothing merges without explicit approval.
