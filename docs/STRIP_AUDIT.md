# Strip audit: removing the legacy layout

Decision record for the `claude/strip-legacy` change. The pre-strip state of the repository is preserved on the remote branch `archive/legacy-layout` (base commit `b3dbe95584015f8a87e594dc5d38693ea10c96dd`), so every removal below is recoverable from git history.

Classification: KEEP, REMOVE, or UNSURE (kept for now, owner to confirm).

## What Proximo depends on outside `proximo/`

Searched `proximo/` (code, pipeline, scripts, tests, e2e, docs, package.json, next.config.ts, vitest/playwright/tsconfig) for anything that reaches outside the folder.

| Reach-out | Where | Verdict |
|---|---|---|
| `nba-contexto/public/data` and `data/mappings/franchise-lineage.json` | `proximo/pipeline/ingest-legacy.ts` only (not part of `data:build`) | One-time, re-runnable snapshot. Its output is committed under `proximo/data/raw/` (listed in `MANIFEST.json`). `data:build` and `data:validate` read only `proximo/data/raw`, `proximo/pipeline/editorial` and `proximo/data/pack`. Without the legacy folder the script cannot run (it throws on the first missing file); it is kept as provenance and its header comment now says so. |
| `path.resolve(__dirname, "../..")` | `pipeline/freshness/*`, `pipeline/review/context.ts` | Resolves to `proximo/` (the files sit in `proximo/pipeline/<dir>`), not the repo root. No reach-out. |
| `docs/rebuild/`, `docs/phase2/`, `docs/phase3/` | cited from `proximo/README.md`, `proximo/docs/*`, `engine/weights.ts`, `engine/eval/fan-pairs.ts`, `pipeline/editorial/band-overrides.tsv` | Documentation citations only (no runtime read). Those folders stay. |
| `docs/ROADMAP.md`, `docs/recall_spec.md` | cited from `proximo/README.md`, `proximo/docs/OWNER_HANDOFF.md`, `.claude/rules`, `.claude/agents` | Stay. |
| Root `package.json`, `tsconfig.json`, `.env.example` | no kept workflow, no Proximo file | Legacy tooling (ts-node scripts for the old enrichment jobs). Vercel builds from `proximo/`. |
| `.github/workflows/seo-audit.yml` | runs `node proximo/scripts/seo-audit.mjs` | Self-contained. |
| `.github/workflows/schedule-health.yml`, `data-freshness.yml` | `working-directory: proximo`, `npm ci` on `proximo/package-lock.json` | Self-contained. Secret used: `PROXIMO_SECRET`. |

Proof is mechanical: Phase 3 of this change runs `data:build` (byte-identical output), `data:fingerprint` (`295fb0e280c2e07c`), `data:validate`, tests, `engine:eval` and `next build` with the legacy folders absent.

## Top-level paths

| Path | Class | Evidence |
|---|---|---|
| `proximo/` | KEEP | The product. |
| `LICENSE` | KEEP | Licence text. |
| `README.md` | KEEP (rewrite) | Describes the old game; replaced by a short Proximo Hoops README. |
| `CLAUDE.md` | KEEP (edit) | Project rules; stale legacy paths and commands updated, policy unchanged. |
| `.claude/` | KEEP (edit) | Agent rules, agents, skills, commands; see section below. |
| `.github/workflows/seo-audit.yml`, `schedule-health.yml`, `data-freshness.yml` | KEEP | Proximo jobs, no legacy path or secret. |
| `.github/workflows/ci.yml` | REMOVE then re-add | Built `nba-contexto/`; replaced by a Proximo CI. |
| `.github/workflows/ai-agent.yml` | REMOVE | Runs `scripts/ai-agent/*.py`; secrets OPENAI_API_KEY, SERPER_API_KEY, SUPABASE_URL, SUPABASE_SERVICE_KEY. |
| `.github/workflows/ai-data-enrichment.yml` | REMOVE | Scheduled (weekly cron); runs `scripts/ai-*.py`, writes `nba-contexto/public/data`; OPENAI_API_KEY. |
| `.github/workflows/br-reconciliation.yml` | REMOVE | Monthly cron; `scripts/br-reconciliation.py`, `nba-contexto/public/data`. |
| `.github/workflows/br-roster-season-refresh.yml` | REMOVE | Writes the legacy roster ledger via `scripts/*.py`. |
| `.github/workflows/data-enrichment-orchestrator.yml` | REMOVE | `scripts/ai-*.py`, `nba-contexto/public/data`; OPENAI_API_KEY. |
| `.github/workflows/nightly-ranking-enrichment.yml` | REMOVE | Root `package.json` scripts and `nba-contexto`; cron already commented out. |
| `.github/workflows/refresh-player-data.yml` | REMOVE | `scripts/refresh-player-data.py`; cron already commented out. |
| `.github/ISSUE_TEMPLATE/`, `pull_request_template.md` | KEEP | Generic, no legacy path. |
| `nba-contexto/` (411 files, ~396 MB on disk) | REMOVE | The legacy Next.js app (Vercel project no longer built from it). |
| `scripts/` (166 files) | REMOVE | Legacy python and node data scripts. No Proximo reference. |
| `data/` (383 files) | REMOVE | Legacy concepts, issues, mappings. Only Proximo link is `ingest-legacy.ts` (see above); output already frozen in `proximo/data/raw`. No file needed moving. |
| `reports/`, `output/`, `ai-context/`, `.cursor/` | REMOVE | Legacy reports, screenshots, AI prompt context, editor config. |
| `roadmap2-10-26` | REMOVE | Stray planning CSV for the legacy product (no extension). |
| Root scratch files: `*.json` (4-ready-players, ai-enrichment-*, ai-wrongdocs-*, BR_REVIEW_FLAGS, concepts-without-old, data-quality-report, missing-players-enriched, player-rankings-output, priority-*, successfully-enriched-3, test-batch*, updated-concepts-br, yao-ming-test), `data-audit-report.txt`, `data-quality-audit-*.txt`, `*.py`, `*.sh`, `progress.md` | REMOVE | One-off outputs of legacy enrichment runs. |
| Root markdown reports (about 70 files: ADD-MISSING-PLAYERS, AI-*, AUTOMATION-*, BR-*, CODE-REVIEW*, COST-ANALYSIS, DATA-*, MIGRATION*, PLAYER_*, QUICK-*, SYSTEM-*, SUPABASE-*, etc.), `CHANGELOG.md` | REMOVE | Status reports and runbooks for the legacy app and its automation. `CHANGELOG.md` covers only the legacy 0.1.0. |
| `CONTRIBUTING.md` | REMOVE then re-add short | Describes the legacy app (emoji-heavy, legacy setup). Replaced by a short accurate version. |
| `SECURITY.md` | KEEP | Generic reporting policy, no legacy path. |
| `package.json`, `package-lock.json`, `tsconfig.json` | REMOVE | Root package is `project-recall-tools` (ts-node scripts for the removed enrichment workflows). No kept workflow or Proximo file uses it. |
| `.vercelignore` | REMOVE | Says "Only nba-contexto is needed"; every path it excludes is removed or irrelevant. Vercel root directory is `proximo`. |
| `.env.example` | REMOVE | Documents OPENAI_API_KEY for legacy python scripts. Proximo reads no `.env` (only PROXIMO_SECRET and PROXIMO_EPOCH, set in Vercel and Actions). |
| `.gitignore` | KEEP (prune) | Legacy-only entries removed. |

## `docs/` (861 tracked files)

| Path | Class | Evidence |
|---|---|---|
| `docs/phase2/`, `docs/phase3/`, `docs/rebuild/` | KEEP | Proximo planning, reviews, playtests, screenshots; cited from `proximo/docs/*` and code comments. |
| `docs/sources/` | KEEP | Franchise-history and data-repair source citations that back `proximo/data/raw/franchises.json` and editorial facts. |
| `docs/recall_spec.md` | KEEP | Product spec cited by CLAUDE.md and `.claude/rules`. |
| `docs/ROADMAP.md` | UNSURE (kept) | Cited by Proximo docs and agent charters. Written 2026-08-12 before the rebuild; owner should confirm it is still the live roadmap or replace it with `proximo/docs/ROADMAP.md`. |
| `docs/BACKLOG.md` | UNSURE (kept) | Self-described living tracker; contents may describe legacy tickets. Owner to confirm. |
| `docs/LAUNCH-GUARD.md` | UNSURE (kept) | Legal and data-compliance checklist (Basketball-Reference and NBA Stats terms). The data sources still apply to Proximo. |
| `docs/STRIP_AUDIT.md` | KEEP | This file. |
| Remaining ~75 top-level `docs/*.md` (DATA-UPDATE-NEEDED, MASTER-CHECKLIST, ranking-*, BR-*, supabase-*, ux-audit, nba-contexto-prd, etc.) | REMOVE | Legacy engineering notes. Only references to them are from the legacy `.claude` skills, hooks and workflows, which are updated or removed. |

## `.claude/`

| Path | Class | Evidence |
|---|---|---|
| `rules/*.md`, `agents/*.md` | KEEP (edit) | Policy preserved; legacy paths replaced (`nba-contexto/public/data/...` ledger now `proximo/data/raw/ledger.json`, `data/` write-guards now `proximo/data/`). `semantic-engine.md` gets a note that Proximo uses an explainable engine, not sentence embeddings. |
| `commands/*.md` | KEEP (edit) | `cd nba-contexto` changed to `cd proximo`. |
| `skills/data-pipeline.md`, `skills/embedding-check.md` | KEEP (rewrite) | Pointed at deleted scripts. Rewritten to `npm run data:build`, `data:validate`, `data:fingerprint`, `engine:eval`. |
| `skills/refactor-clean.md`, `skills/test-workflow.md`, `agents/data-validator.md` | KEEP (edit) | Stale script paths replaced. |
| `hooks.json` | KEEP (edit) | Hooks ran `cd nba-contexto`; changed to `proximo`, concept-data reminder repointed. |
| `IMPLEMENTATION-SUMMARY.md`, `TEST-WORKFLOW-REPORT.md` | REMOVE | One-off setup and test-run reports of the legacy app. |
| `README.md`, `mcp-config-recommendations.md`, `statusline-config.md` | KEEP (edit) | Generic Claude Code tooling notes; dead links removed. |

## Unsure items left for the owner

1. `docs/ROADMAP.md`, `docs/BACKLOG.md`: kept; confirm they are still live, or fold into `proximo/docs/ROADMAP.md`.
2. `docs/LAUNCH-GUARD.md`: kept; confirm it still reflects the Proximo launch compliance plan.
3. Vercel and GitHub settings outside the repo (Vercel project root `proximo`, repo secrets OPENAI_API_KEY, SERPER_API_KEY, SUPABASE_*) cannot be verified from the repo. The unused secrets can be deleted once the owner confirms.
