# Proximo Hoops Roadmap

> Last updated: 2026-08-12
> Integrity Level: **B - Polished Indie Product** (upgrade to C when scale justifies)
> North Star Metric (30-day focus): **Returning players per week**

---

## How This Document Works

Single source of truth for what gets built and when.

1. **Strategic Epics** - The big bets
2. **Sprint Plans** - Time-boxed execution with Definition of Done
3. **Control Systems** - Drift prevention
4. **Parking Lot** - Idea containment
5. **Working With Claude** - How to execute daily

---

## Current State (as of 2026-02-18)

### What's Shipped (as of Feb 18)
- Core gameplay loop (daily puzzle, semantic ranking, autocomplete, hints)
- Ranking engine v2 (teammate + era + embedding + popularity weights)
- Precomputed rankings for puzzles 1-90 in Supabase
- Full admin dashboard (analytics + Calendar macro view, feedback triage, data quality, job runner)
- Arcade V2 theme (compact + Jam variants), V3 (Pixel-Flat + NBA Jam palette), V4 (Preview wiring)
- Canonical button system (`ui/Button`) + tokenized 8-bit design system
- Guest profiles with localStorage + optional cloud sync
- Share flow with emoji grid
- Nightly cron for ranking warmup
- Hints system overhaul: persistence, explanations, progressive reveal, last-resort tiers
- Hint quality cleanup: no city hints, canonical team/college, strict one-hint-per-type
- Fuzzy autocomplete with edit-distance tier (handles "labron", "micheal", etc.)
- Player profile pages (`/hoops/players/[slug]`) — 731 athletes, server-rendered
- URL structure under `/hoops`, domain migrated to `playproximo.com`
- SEO: player pages with OG tags, profile page typography/surface consistency pass
- Full rankings modal: athlete names link to player pages
- Admin analytics with Vercel Web Analytics integration + first-party event tracking
- Legal page (`/legal/data-sources`) + site footer
- `is_guessable` normalization: 2,701 true / 259 false / 0 missing (out of 2,960)
- 5 wrong-sport canonical docs fixed (AJ Green, Alex Stepheson, Carl Thomas, Chris Porter, Derek Anderson)

### Data State (as of Feb 18)
- `player-season-team.json`: 20,335 records, 3,992 unique players (1970–2026) ✅
- `teammate-relationships.json`: 2,700 players, 145,110 teammate pairs with `games_played_together` ✅
- `all-concepts.json` (public): 870 total concepts — 731 athletes, 139 other (teams, cities, etc.)
- `team_history` in athlete metadata: only 54/731 have it ⚠️
- `games_played` in athlete metadata: only 1/731 has it ⚠️
- `seasons_played` in athlete metadata: 0/731 ⚠️

### Known Debt
- 259 athletes with `is_guessable=false` still in pool (need continued audit)
- `team_history`, `games_played`, `seasons_played` not populated on most athletes — blocks Overtime + hint strength
- Teammate relationships exist but are not validated against enriched season data
- Ranking weight changelog not documented
- Lint baseline: 98 errors / 53 warnings (pre-existing, unrelated to recent sprints)
- No clear data freshness visibility in admin

### Honest Assessment
The UI system is polished and the data backend is ahead of the audience. Player pages exist but SEO metadata templates, sitemap, and canonical URL enforcement are the remaining Sprint 1 blockers. **The next highest-leverage overnight job is a data enrichment pass** that writes `team_history`, `games_played`, and `seasons_played` into athlete metadata from the already-fetched `player-season-team.json` — enabling Overtime questions and stronger hints without any new API calls.

---

## Strategic Epics

| # | Epic | Phase | Why It Matters | Target Sprint |
|---|------|-------|---------------|---------------|
| E1 | SEO & Growth Pages | Growth | Organic discovery — highest leverage move | Sprint 1 |
| E2 | Hint System Overhaul | Player Experience | Visible improvement players can feel | Sprint 1 |
| E3 | Context Algorithm | Core Differentiation | Rankings feel human, not mechanical | Sprint 2 |
| E4 | Data Infrastructure | System Health | Reliable, observable data pipeline | Sprint 2 |
| E5 | Overtime Mode | Retention | Second engagement loop — turns solved puzzle into daily ritual | Sprint 3 |
| E6 | YKB Token System | Retention | Progression and identity (simple version) | Sprint 3 |
| E7 | Rare Guess Feedback | Engagement | Reward deep-cut knowledge | Sprint 3 |
| E8 | Auth + Session Persistence | Retention | Cross-device persistence | Sprint 4 |
| E9 | Hardening + Monetization | Sustainability | Integrity Level C upgrades + revenue | Sprint 5+ |
| E10 | Legal & Data Source Compliance | Risk Management | Defensible data sourcing for launch and monetization | Sprint 1 + Sprint 5+ |
| E11 | Proximo Sports Rebrand | Brand Identity | Professional domain + brand migration while traffic is low | Sprint 1.5 |

---

## Sprint 1: Growth + Player Polish

**Sprint Goal:** Get found by new players. Give existing players something to notice.

**Duration:** ~2 weeks (target end: 2026-02-25)

**Why this first:** Every week without SEO pages is compounding search index time lost. Hint improvements give you something to tell people about. Both are player-visible.

### Definition of Done

Sprint 1 is done when:
- [x] At least 20 historical player pages live and indexed (731 athlete pages at `/hoops/players/[slug]`)
- [ ] Dynamic sitemap generated and submitted (T-104)
- [x] Open Graph meta tags working on player pages; puzzle-day OG still pending
- [ ] Crawlability validated: Google can fetch page HTML + CSS/JS for homepage, daily puzzle page, and a sample player page (T-109)
- [ ] Robots/index controls set: public pages crawlable, admin/private routes excluded (T-110)
- [ ] Canonicalization set: one indexable URL per page (T-117)
- [ ] Title + snippet metadata quality pass complete (T-118)
- [ ] Player-page images have descriptive alt text and proper dimensions (T-120)
- [ ] Internal link text is descriptive; untrusted outbound links use `rel="nofollow ugc"` (T-121)
- [x] Daily player pool expanded to 200+ eligible players
- [x] Pool expansion validated (no ranking errors, clean metadata)
- [x] Hints persist across page refresh
- [x] Hint explanations show WHY ("teammates on the 2012 Heat")
- [x] Hint quality DoD met: no city hints, one standard hint per type, no duplicate college hints
- [x] Last-resort reveal live: top 50/25/10 tiers unlock at 5/10/15 guesses, each tier single-use
- [ ] Returning players per week measured as baseline
- [x] **Legal compliance:** Data attribution page live (`/legal/data-sources`), player pages have original value, takedown contact implemented
- [ ] **Data enrichment:** `team_history` / `games_played` / `seasons_played` populated on all athletes (T-125–T-129, overnight job)

### Tasks

| ID | Task | Description | Owner | Status | Priority |
|----|------|-------------|-------|--------|----------|
| **SEO Pages** | | | | | |
| T-101 | Design player page template | Layout: player name, teams, years, era, key teammates. CTA: "Play today's puzzle." Server-rendered for SEO | Claude | DONE | P0 |
| T-102 | Build `/players/[slug]` route | Dynamic Next.js route pulling from concepts data. SSG via generateStaticParams | Claude | DONE | P0 |
| T-103 | Generate all 2,960 player pages | All athletes generated at build time. Internal teammate cross-linking | Claude | DONE | P0 |
| T-104 | Dynamic sitemap | Auto-generate sitemap.xml from all player pages + daily puzzle | Claude | TODO | P0 |
| T-105 | Open Graph tags | Per-puzzle OG image/description. Per-player-page OG tags (player pages done, puzzle OG pending) | Claude | PARTIAL | P1 |
| T-106 | Submit to Google Search Console | Sitemap submission + request indexing for key pages | You | TODO | P1 |
| T-107 | Replace NBA.com outbound links with internal player pages | GuessListPanel links to nba.com/player → /players/[slug]. Full rankings modal athlete links DONE; main guess list and profile pages still point outbound | Claude | PARTIAL | P1 |
| T-108 | Player page visual redesign | Career timeline bar, position badges, achievement icons, typography/surface consistency pass — DONE. Two-column hero with jersey placeholder still pending | Claude | PARTIAL | P1 |
| T-109 | Crawlability + rendering audit | Validate Googlebot can access required JS/CSS and sees same core content as users. Use Search Console URL Inspection for `/`, `/hoops`, `/hoops/players/[slug]` | You/Claude | TODO | P0 |
| T-110 | Robots + indexing controls | Finalize `robots.txt`; ensure no accidental blocks for JS/CSS/assets. Add `noindex` for admin/private/test pages | Claude | TODO | P0 |
| T-117 | Canonical URL policy | Enforce one URL per player page (slug normalization + redirects). Add self-referencing canonical on indexable templates | Claude | TODO | P0 |
| T-118 | Title + meta description templates | Unique, descriptive title/meta templates for homepage, puzzle page, and player pages. Avoid duplicate boilerplate snippets | Claude | TODO | P0 |
| T-119 | Structured data baseline | Add and validate schema (at minimum `BreadcrumbList` + `WebPage`/`ProfilePage` where appropriate) for player pages | Claude | TODO | P1 |
| T-120 | Image SEO baseline | Ensure meaningful `alt` text, explicit width/height, and modern formats for key player-page images | Claude | TODO | P1 |
| T-121 | Link hygiene pass | Replace weak anchor text with descriptive anchors; apply `rel="nofollow ugc"` to untrusted/user-generated outbound links | Claude | TODO | P1 |
| T-122 | Content quality refresh loop | Define monthly review: update stale pages, improve clarity/headings, remove thin/low-value pages | You | TODO | P1 |
| T-123 | Promotion checklist for discovery | Publish new content to social/community channels and track first referral sources to accelerate crawl + discovery | You | TODO | P2 |
| T-124 | Search Console monitoring cadence | Create a bi-weekly review: indexing coverage, query impressions, CTR, and pages with duplicate/canonical warnings | You | TODO | P1 |
| **Data Enrichment (Pool Expansion)** | | | | | |
| T-111 | Audit metadata coverage | `team_history` only 54/731; `games_played` only 1/731; `seasons_played` 0/731. Season source data (20,335 records, 3,992 players) already fetched and ready | Claude | DONE | P0 |
| T-112 | Define enrichment sources | `player-season-team.json` is the primary source (already fetched). Basketball-Reference `br_id` on 724/731 athletes for supplemental data | You | DONE | P0 |
| T-113 | Enrich top 200 players | achievements (All-Star, All-NBA, MVPs, championships, HOF) populated for top 200. `team_history` / `games_played` / `seasons_played` NOT yet populated (overnight job) | Claude/Codex | PARTIAL | P0 |
| T-114 | Rebuild daily player pool | Daily pool rebuilt from enriched data | Claude | DONE | P0 |
| T-115 | Validate pool expansion | Pool count meets 200+ target; no NaN values | Claude | DONE | P0 |
| T-116 | Document enrichment pipeline | Add source attribution and refresh cadence to docs/DataEnrichment.md | Claude | TODO | P1 |
| **Overnight Data Refresh (NEW)** | | | | | |
| T-125 | Write enrich-athlete-seasons.ts | Script: read `player-season-team.json` → derive `team_history`, `games_played`, `seasons_played` per athlete → write back to `all-concepts.json`. Uses existing `nba_player_id` to join. No new API calls needed | Claude | TODO | P0 |
| T-126 | Validate enriched season data | Spot-check 20 athletes (mix of single-team, multi-team, traded mid-season). Verify: no duplicate teams in history, games_played sums correctly, years_active aligns | Claude | TODO | P0 |
| T-127 | Rebuild season stints + validate teammate relationships | Run `build-season-stints.ts` → re-derive teammate pairs from season overlap → diff against existing `teammate-relationships.json` → flag any contradictions > 10 games | Claude | TODO | P0 |
| T-128 | Validate hint concept strength | After enrichment: re-generate hints for 10 daily-pool players, verify teammate hints reference correct `games_played_together`, team hints use longest-tenure team | Claude | TODO | P1 |
| T-129 | Rebuild daily player pool post-enrichment | Re-run `build-daily-player-pool.ts` after `games_played` and `seasons_played` are populated. **Not superseded by `docs/MVP-DATA-CONTRACT.md`'s Structurally Complete Candidate count (575)** — that count is presence-only, not a validated launch set. Pool regeneration and its own validation against the Internally Consistent Candidate dimension (currently 595, data-quality only, see the contract §4.2a) remain separate, still-open work. Committed pool artifact today: 59 players, one with a broken player_id (Jokić — see contract §4.4) | Claude | TODO | P0 |
| **Hint Polish** | | | | | |
| T-201A | Hint persistence hardening | Schema-versioned localStorage, migration fallback, persist last-resort tier usage | Claude | DONE | P0 |
| T-202A | Hint quality cleanup | Remove city hints, canonical team/college matching, strict one-hint-per-type, initials support | Claude | DONE | P0 |
| T-203A | Progressive hint order update | Enforce reveal order: Team -> College -> Award -> Era -> Position -> Nationality -> Initials | Claude | DONE | P1 |
| T-203B | Last-resort reveal tiers | Top 50/25/10 reveal-as-guess, unlock gates (5/10/15), one use per tier, exclude answer | Claude | DONE | P1 |
| **Debt Cleanup** | | | | | |
| T-301 | Fix `is_guessable` gaps | 2,701 true / 259 false after Feb 13 normalization pass. Continue audit on remaining 259 | Claude | PARTIAL | P1 |
| T-302 | Fix wrong-sport canonical docs | AJ Green, Stepheson, Carl Thomas, Chris Porter, Derek Anderson — DONE | Claude | DONE | P1 |
| T-303 | Clean up temp test scripts | `test-awards-scaling.mjs` deleted. Check for remaining temp scripts | Claude | PARTIAL | P2 |
| T-304 | Fuzzy search for similar names | Edit-distance tier added to autocomplete. "labron" → LeBron confirmed working | Claude | DONE | P1 |
| **Legal & Data Compliance (Pre-Launch)** | | | | | |
| T-311 | Add data attribution footer | `/legal/data-sources` page live + SiteFooter with data email | Claude | DONE | P0 |
| T-312 | Add original value to player pages | Puzzle hints, era context, semantic comparisons, FAQ on player pages | Claude | DONE | P0 |
| T-313 | Minimize raw BR stats on player pages | No per-season stat grids — current pages show team history + career arc only | Claude | DONE | P1 |
| T-314 | Implement takedown contact | Footer + /legal page with contact email | Claude | DONE | P1 |
| T-315 | Review LAUNCH-GUARD.md checklist | Pre-launch legal readiness review before DNS cutover | You | TODO | P0 |

### Execution Order

```
Week 1: T-101 → T-102 (SEO template + route, already started)
         T-109 → T-110 (crawlability + robots/index controls, parallel)
         T-111 → T-112 (audit gaps + identify sources, parallel)
         T-201A → T-202A (hint persistence hardening + quality cleanup, parallel)
         T-301 → T-302 (debt cleanup, parallel)
         T-311 (data attribution footer, parallel) ← LEGAL
         T-312 (add original value to player pages: puzzle hints + fan knowledge score) ← LEGAL

Week 2: T-103 (generate player pages, depends on clean data)
         T-113 → T-114 → T-115 (enrich players + rebuild pool + validate)
         T-104 → T-105 → T-106 (sitemap + OG + submission)
         T-117 → T-118 → T-119 → T-120 → T-121 (canonical + metadata + schema + images + links)
         T-203A → T-203B (progressive reveal + last-resort tiers)
         T-122 → T-124 (content refresh + monitoring cadence, You)
         T-123 (promotion checklist, You)
         T-313 (minimize raw BR stats, parallel) ← LEGAL
         T-314 (implement takedown contact, You) ← LEGAL
         T-315 (review LAUNCH-GUARD.md, You) ← LEGAL
         T-116 → T-303 (documentation + cleanup)
```

### SEO Guardrails (Do Not Over-Invest)

- No `meta keywords` implementation task (no ranking value)
- No keyword stuffing targets or minimum word-count goals
- No TLD/domain-name keyword obsession as a ranking strategy
- No heading-count micromanagement; prioritize clarity for readers

---

## Sprint 1.5: Proximo Sports Rebrand

**Sprint Goal:** Migrate to professional domain and brand identity while traffic is low.

**Duration:** ~3-5 days (target end: ~2026-02-28)

**Why now:** After SEO infrastructure is built (Sprint 1) but before major growth efforts (Sprint 2+). Rebranding with 10 users is smart. Rebranding with 500 users is painful.

### Definition of Done

Sprint 1.5 is done when:
- [ ] `proximosports.com` (or chosen domain) purchased and DNS configured
- [ ] All references to "Proximo Hoops" updated to "Proximo Sports" (or chosen brand name)
- [ ] 301 redirects from old domain to new domain working
- [ ] Optional announcement pop-up implemented with toggle (can enable for 1 week, then disable)
- [ ] Google Search Console updated with new domain property
- [ ] Sitemap resubmitted under new domain
- [ ] Social media handles/profiles updated (if any exist)
- [ ] All players see new branding on next visit

### Tasks

| ID | Task | Description | Owner | Status | Priority |
|----|------|-------------|-------|--------|----------|
| **Domain & DNS** | | | | | |
| T-351 | Purchase `proximosports.com` domain | Register via Namecheap/Google Domains. Budget: ~$15/year | You | TODO | P0 |
| T-352 | Configure DNS for new domain | Point A/CNAME records to Vercel. Add to Vercel project domains | You | TODO | P0 |
| T-353 | Set up 301 redirects from old domain | If old domain exists: permanent redirect to new domain. Preserve SEO equity | Claude | TODO | P0 |
| **Brand Update** | | | | | |
| T-354 | Update all copy references | Find/replace "Proximo Hoops" → "Proximo Sports" across all pages, metadata, OG tags | Claude | TODO | P0 |
| T-355 | Update page titles and meta descriptions | Site title, OG titles, meta descriptions reflect new brand | Claude | TODO | P0 |
| T-356 | Design simple wordmark/logo | Clean text logo or minimal icon. 8-bit aesthetic. Can be very simple for now | You/Claude | TODO | P1 |
| T-357 | Update favicon | Replace favicon with Proximo branding (can be just "P" icon) | Claude | TODO | P1 |
| **Announcement & User Experience** | | | | | |
| T-358 | Build rebranding announcement modal | One-time modal: "Proximo Hoops is now Proximo Sports!" with toggle flag in admin | Claude | TODO | P0 |
| T-359 | Add admin toggle for announcement | `/admin` panel: enable/disable announcement modal. Show for 1 week post-launch, then disable | Claude | TODO | P0 |
| T-360 | Update localStorage keys (if needed) | Migrate `nba-contexto-*` → `proximo-*` keys gracefully, or keep legacy keys working | Claude | TODO | P1 |
| **SEO Migration** | | | | | |
| T-361 | Add new domain to Google Search Console | Create new property for `proximosports.com` | You | TODO | P0 |
| T-362 | Submit new sitemap | Submit sitemap under new domain. Keep old domain sitemap pointing to redirects temporarily | You | TODO | P0 |
| T-363 | Update robots.txt | Ensure robots.txt references new domain in sitemap URL | Claude | TODO | P1 |
| **Social & External** | | | | | |
| T-364 | Update social media profiles | Twitter/X, any other social handles. Update bio, links, branding | You | TODO | P2 |
| T-365 | Update GitHub repo description | If public: update repo description to reference Proximo Sports | You | TODO | P2 |

### Execution Order

```
Day 1: T-351 → T-352 (purchase domain + DNS, You)
       T-354 → T-355 (update all copy/metadata, Claude, parallel)

Day 2: T-356 → T-357 (design wordmark + favicon, parallel)
       T-358 → T-359 (build announcement modal + admin toggle, Claude)

Day 3: T-353 (set up 301 redirects, after DNS propagates)
       T-360 (localStorage migration if needed)
       T-361 → T-362 → T-363 (Search Console + sitemap, You + Claude)

Day 4-5: T-364 → T-365 (social media + external cleanup)
         Final testing: visit old domain → redirects → new domain
         Enable announcement modal via admin toggle
```

### Brand Name Options (if "Proximo Sports" is not final)

If you haven't fully committed to "Proximo Sports", here are alternatives to consider:

- **Proximo** (just "Proximo", drop "Sports") - cleaner, more tech/puzzle feel
- **Proximo Games** - if you plan multi-sport expansion
- **Recall Sports** - ties to "Project Recall" codename, emphasizes memory/knowledge
- **Context Sports** - literal description of the mechanic

**Recommendation:** "Proximo" (single word) - Latin for "nearest/closest", clean, memorable, domain likely available (.com, .app, .gg)

---

## Sprint 2: Context + Data Health

**Sprint Goal:** Make rankings smarter. Make data trustworthy. Now with more players to validate against.

**Duration:** ~2 weeks (target end: ~2026-03-11)

### Definition of Done

Sprint 2 is done when:
- [ ] `ContextSignals.md` finalized and checked in
- [ ] Refresh cadence documented in `DataRefreshSchedule.md` — drafted (`docs/DataRefreshSchedule.md`), pending merge and Cory's cadence sign-off (T-503)
- [ ] Admin shows data freshness timestamps and job health
- [ ] Context signals integrated into scoring with capped influence (max 30%)
- [ ] Team USA Olympics teammate links available as a context signal input
- [ ] Debug view shows signal breakdown for any player pair
- [ ] Regression tests pass for narrative clusters (Banana Boat, Shaq/Kobe, Bird/Magic)

### Tasks

| ID | Task | Description | Owner | Status | Priority |
|----|------|-------------|-------|--------|----------|
| **Context Algorithm** | | | | | |
| T-401 | Define context signal taxonomy | All non-stat signals: era, draft class, narrative, Team USA, All-Star, rivalry, mentor/protege, family, trade history | Claude | TODO | P0 |
| T-402 | Ranking vs hint signals | Ranking signals: era, teammate, rivalry, narrative cluster. Hint-only: draft class, college, position archetype | Claude | TODO | P0 |
| T-403 | Assign signal weights | Relative weighting and caps. Max context boost = 30% of final score | Claude | TODO | P0 |
| T-404 | Write ContextSignals.md | Authoritative spec: signal names, data sources, weight ranges, examples, edge cases | Claude | TODO | P0 |
| T-409 | Add Team USA Olympics teammate links | Build Team USA Olympics roster links (same squad/year) and expose them in the context data model for ranking + hints | Claude | TODO | P1 |
| T-405 | Integrate context into scoring | Combine base similarity with context modifiers in `similarity.ts` | Claude | TODO | P0 |
| T-406 | Cap context influence | Hard cap at 30% influence. Narrative cannot overpower base rankings | Claude | TODO | P0 |
| T-407 | Regression test narrative clusters | Validate: Banana Boat, Jordan Bulls, Shaq/Kobe, Bird/Magic, Heatles | You | TODO | P1 |
| T-408 | Scoring debug view | Admin-only view showing signal breakdown for any player pair | Claude | TODO | P1 |
| **Data Infrastructure** | | | | | |
| T-501 | Audit current data refresh actions | Document all manual and automated updates: what runs, when, what it touches. See `docs/data-refresh-inventory.md` (full audit: 7 GH Actions workflows, admin job runner, Vercel cron, manual npm scripts, ~95-file `scripts/` long tail) | You | DONE | P0 |
| T-502 | Unify refresh logic | Consolidate redundant flows into single pipeline | Claude | TODO | P1 |
| T-503 | Define refresh cadence | Per dataset: rosters=weekly, rankings=nightly, enrichment=monthly. `docs/DataRefreshSchedule.md` proposes starting cadences per field — still needs Cory's explicit sign-off on the actual numbers | You | TODO | P0 |
| T-504 | Write DataRefreshSchedule.md | Canonical schedule document. Drafted as a companion to `docs/MVP-DATA-CONTRACT.md` (see MVP Data Foundation PR) | You | PARTIAL | P1 |
| T-505 | Surface data freshness in admin | Last-updated timestamps per dataset. DONE: `/admin/data-freshness` page + `data_freshness`-backed API exist and render. GAP: `data_freshness` has no scheduled writer — only manual scripts (`ai-agent.yml`, dormant; `migrate-to-supabase.py`, ad hoc) write to it, so it doesn't reflect current dataset freshness. No per-dataset rollup. See `docs/data-refresh-inventory.md` §7 | Claude | PARTIAL | P1 |
| T-506 | Job health indicators | Failed jobs, stale data warnings, last-run status in admin. DONE: `/admin/scripts` shows last-run status/duration/log snippet per admin one-click job (`job_runs` table). GAP: covers only the 5 admin-allowlisted jobs, not the GitHub Actions cron workflows (the actual scheduled automation); "stale data warnings" don't exist (dashboard's data-health alerts are completeness %, not time-based staleness). See `docs/data-refresh-inventory.md` §7 | Claude | PARTIAL | P1 |
| T-507 | Handle mid-season trades in data | Players traded mid-season show on multiple teams in same year. Ensure teammate data, team_history, and player pages handle split-season correctly | Claude | TODO | P1 |
| T-508 | Normalize local JSON vs Supabase data | Audit drift between all-concepts.json and Supabase concepts table. **Architecture decision made 2026-08-12: JSON is canonical for MVP, Supabase is a derived cache — see `docs/MVP-DATA-CONTRACT.md` §1.** Sync-direction implementation (actually building the cache-sync mechanism) still TODO | Claude | PARTIAL | P0 |

---

## Sprint 3: Overtime + Progression

**Sprint Goal:** Give players a second reason to play each day. Add simple progression.

**Duration:** ~2 weeks (target end: ~2026-03-25)

**Why Overtime first:** Overtime is the highest-impact retention feature that uses entirely existing data. No new APIs, no enrichment required. YKB tokens layer on top of Overtime naturally (award tokens for Overtime scores).

### Definition of Done

Sprint 3 is done when:
- [ ] Overtime mode unlocks after solving the daily puzzle (5 multiple-choice questions)
- [ ] Questions generated dynamically from existing data (teammates, teams, position, college, era)
- [ ] Distractor generation produces plausible wrong answers without false positives
- [ ] Score shown at end (X/5) with tier label (Hall of Fame → G-League)
- [ ] Overtime score included in share text
- [ ] Overtime results persist in localStorage (can't replay same day)
- [ ] YKB Tokens awarded for play actions (client-side tracking, Supabase insert)
- [ ] Token balance visible in profile
- [ ] Rare guess detection working (bottom 10% frequency)
- [ ] Returning players per week tracked and compared to Sprint 1 baseline

### Data Audit: What Overtime Can Use Today

| Question Category | Data Source | Coverage | Viable Now? |
|---|---|---|---|
| **Teammates** ("Who did X play the most games with?") | `teammate-relationships.json` — has `games_played_together` per pair | 2,700 athletes | Yes |
| **Teams** ("Which team did X play for?") | `metadata.teams` array | 91% (2,704/2,960) | Yes |
| **Position** ("What position did X play?") | `metadata.positions` | 95% (2,804/2,960) | Yes |
| **College** ("Where did X play college ball?") | `metadata.college` | 98% (2,913/2,960) | Yes |
| **Career Era** ("Which decade did X start?") | `metadata.years_active` | 100% | Yes |
| **Achievements** ("How many All-Star selections?") | `metadata.achievements` | 4% (109) — enrichment script ready | After enrichment |
| **Draft** ("What year was X drafted?") | Not in metadata | 0% | Needs new data |
| **Per-team games** ("Which team did X play the most games for?") | `metadata.team_history` | 7% (54/731); overnight T-125 job will bring to ~95% | After T-125 overnight job |

**V1 launches with 5 categories.** Per-team games and achievement questions unlock after T-125 overnight enrichment completes. Draft data is a Sprint 4+ enrichment task.

### Tasks

| ID | Task | Description | Owner | Status | Priority |
|----|------|-------------|-------|--------|----------|
| **Overtime Mode (E5)** | | | | | |
| T-601 | Question generator engine | Core engine: given an athlete ID, generate N questions from available data categories. Each question returns `{ question, options: string[], correctIndex, category }`. Must validate that correct answer is unambiguous | Claude | TODO | P0 |
| T-602 | Teammate question type | "Who did [player] play the most games with?" — pull top teammate from `teammate-relationships.json`, generate 3 plausible distractors (same era, different team) | Claude | TODO | P0 |
| T-603 | Team question type | "Which of these teams did [player] play for?" — correct = random team from `metadata.teams`, distractors = teams NOT in their list, same conference preferred | Claude | TODO | P0 |
| T-604 | Position question type | "What position did [player] play?" — correct from `metadata.positions`, distractors = other positions. Skip if player has generic "Guard"/"Forward" only | Claude | TODO | P0 |
| T-605 | College question type | "Where did [player] play college basketball?" — correct from `metadata.college`, distractors = other colleges from same conference/tier | Claude | TODO | P0 |
| T-606 | Era/timeline question type | "Which decade did [player] begin their NBA career?" — derive from `years_active`, distractors = adjacent decades. Alt: "Which of these players overlapped with [player]?" using `years_active` ranges | Claude | TODO | P0 |
| T-607 | Distractor generation system | Shared logic for generating plausible wrong answers. Rules: (1) distractors must be definitively wrong, (2) prefer same-era/same-conference for plausibility, (3) never include correct answer as distractor, (4) randomize option order | Claude | TODO | P0 |
| T-608 | Overtime UI — question carousel | 5-question flow: question text, 4 option buttons, instant feedback (correct/wrong highlight), auto-advance after 1.5s. Arcade-themed styling | Claude | TODO | P0 |
| T-609 | Overtime UI — score screen | Final screen: X/5 score, tier label (5/5=Hall of Fame, 4/5=All-Star, 3/5=Starter, 2/5=Bench, 0-1=G-League), share button, return to main | Claude | TODO | P0 |
| T-610 | Overtime entry point | "Play Overtime" button in CompletedGameModal after solving. Disabled if already played today. Store completion in localStorage keyed by puzzle number | Claude | TODO | P0 |
| T-611 | Share text integration | Append Overtime score to existing share text: `Overtime: 4/5 All-Star` | Claude | TODO | P1 |
| T-612 | Overtime persistence | Store Overtime state per puzzle number in localStorage: questions, answers, score, completed flag. Prevent replay | Claude | TODO | P1 |
| T-613 | Achievement question type (post-enrichment) | "How many All-Star selections did [player] earn?" — only available after enrichment script populates `metadata.achievements`. Skip athletes without data | Claude | TODO | P2 |
| **YKB Tokens (Simple Version, E6)** | | | | | |
| T-621 | Define token actions | What earns tokens: daily solve (+10), streak bonus (+5/day), rare guess (+3), first try (+25), Overtime 5/5 (+15), Overtime 4/5 (+10), Overtime 3/5 (+5) | You | TODO | P0 |
| T-622 | Token storage | Supabase table with action, amount, timestamp, session_id. Simple insert, no server-side validation yet | Claude | TODO | P0 |
| T-623 | Token balance UI | Show balance in profile. Subtle, calm accumulation aesthetic | Claude | TODO | P1 |
| T-624 | Token awarding logic | Award on game events + Overtime completion. Client triggers insert. Good enough for now | Claude | TODO | P0 |
| **Rare Guess Feedback (E7)** | | | | | |
| T-701 | Define rarity thresholds | Bottom 10% of guess frequency = rare. First-ever guess = ultra rare | You | TODO | P0 |
| T-702 | Rarity seed data | Pre-compute guess frequency baseline from `analytics_events` | Claude | TODO | P1 |
| T-703 | Rare guess visual flair | Subtle badge/glow. Not distracting. Tone: impressed, not congratulatory | Claude | TODO | P1 |
| T-704 | Deep cut feedback copy | Write copy for rare guess moments | You | TODO | P1 |

### Execution Order

```
Week 1: T-601 → T-607 (question generator + distractor engine — core logic, no UI)
         T-602 → T-606 (all 5 question types, parallel with generator)
         T-701 (define rarity thresholds, You)
         T-621 (define token actions, You)

Week 2: T-608 → T-609 (Overtime UI — carousel + score screen)
         T-610 → T-612 (entry point + share + persistence)
         T-622 → T-624 (token storage + UI + awarding)
         T-702 → T-704 (rare guess data + flair + copy)
         T-613 (achievement questions, if enrichment complete)
```

### Overtime Design Decisions (Owner: You)

Before implementation begins, decide:
1. **Timer or no timer?** Recommendation: No timer for v1 (matches calm puzzle tone). Add optional timer in future expansion.
2. **Question count:** 5 confirmed? Or start with 3 for v1?
3. **Replay:** Can users replay Overtime on past puzzles, or daily-only?
4. **Difficulty scaling:** Same difficulty for all players, or harder questions for longer-tenured players?

---

## Sprint 4: Auth + Persistence

**Sprint Goal:** Returning players can save progress across devices.

**Duration:** ~2 weeks (target end: ~2026-04-08)

**Only matters once people want to come back.** If returning players per week hasn't grown by Sprint 4, re-evaluate whether auth is the right investment.

### Tasks (High-Level)

| ID | Task | Owner | Priority |
|----|------|-------|----------|
| T-801 | Passwordless email auth (magic links via Supabase) | Claude | P0 |
| T-802 | Session claim flow (merge localStorage into Supabase profile) | Claude | P0 |
| T-803 | Guest session edge case audit (incognito, multi-tab, cleared cache) | You | P0 |
| T-804 | Social login (Apple/Google) | Claude | P2 |
| T-805 | Share flow copy optimization | You | P1 |

---

## Sprint 5+: Hardening + Sustainability

**Sprint Goal:** Upgrade to Integrity Level C. Add revenue.

**When:** Only after returning players per week > 50.

### Integrity Level C Upgrades
- Server-side token validation (replace client-side awarding)
- Append-only ledger migration (no balance mutation)
- RLS on all user-data tables
- Anti-cheat on token actions

### Revenue
- Buy Me a Coffee integration (footer or post-game)
- Ad infrastructure scaffold (disabled until scale)
- Supporter badge for tippers

### Legal & Data Source Hardening (Pre-Monetization)

**Required before ads/premium/sponsorship:**

| ID | Task | Description | Owner | Priority |
|----|------|-------------|-------|----------|
| T-901 | Evaluate licensed data providers | Get quotes: SportsData.io, NatStat, Sportradar. Document costs vs risk | You | P0 |
| T-902 | Define monetization data strategy | Decision: (A) Stay with current + heavy original value, (B) Switch to licensed, (C) Hybrid (free=current, premium=licensed) | You | P0 |
| T-903 | Implement chosen data strategy | Execute data source migration if needed. Update attribution, add value layers, or integrate licensed API | Claude | P0 |
| T-904 | Legal review (optional) | If budget allows: consult IP attorney on ToS compliance and transformative use doctrine | You | P2 |
| T-905 | Document data lineage | Full audit trail: which data came from where, when enriched, what's derived vs raw | Claude | P1 |

---

## Parking Lot

> Ideas that are valid but NOT scheduled. Max one promotion per weekly reset.

| Idea | Why It's Parked | Promote When |
|------|----------------|-------------|
| Player Packs (Era/Role Players) | Expansion before retention | After YKB tokens ship and retention improves |
| Other Sports Proximo | NBA-only until proven | After 500+ daily players or revenue |
| PvP / Head-to-Head | Massive complexity | After single-player fully polished |
| Difficulty modes | Splits small player base | After 200+ daily players |
| Timer mode | Violates calm principle | Probably never |
| Achievement badges | Not a retention driver yet | After YKB tokens prove engagement |
| Archive mode | Partially built, low priority | After new player growth |
| Leaderboards | Requires auth + anti-cheat | After Sprint 4 auth ships |
| Admin manual refresh controls | Nice-to-have, not blocking | If data staleness becomes a real problem |
| Context signals for stats | Over-engineering | If narrative signals prove insufficient |
| Overtime: Hard Mode | Deeper trivia (draft pick, exact stat lines) | After Overtime v1 proves engagement |
| Overtime: Timed leaderboard | Competitive speed mode with global ranking | After auth ships (Sprint 4) |
| Overtime: Draft question type | Requires draft_year/draft_pick/draft_team enrichment (0% coverage today) | After draft data enrichment |
| Overtime: Season-specific editions | "2012 Season Edition" — requires per-season stat data | After per-season data exists |
| Overtime: Community percentile | "You scored better than 73% of players" | After sufficient volume for meaningful percentiles |

---

## Control Systems

### 1. Weekly Reset (Every Monday, 5 min)

Five questions. Answer them in your head or a quick note. No ceremony.

1. What shipped?
2. What broke?
3. What confused me?
4. Promote ONE parking lot item? (usually no)
5. Next sprint goal (if transitioning)?

### 2. North Star Metric

**Current:** Returning players per week

**Why:** With ~80 visits and ~10 repeats, you need to know if the core loop retains. Completion rate is meaningless at this volume.

**How to measure:** Unique session IDs appearing in `analytics_events` across 2+ distinct days in a 7-day window.

**Rotate after 30 days to one of:**
- Completion rate (once volume > 200/week)
- Average guesses per session
- Organic search impressions (once SEO pages live)

### 3. Integrity Level B (Current)

What this means right now:
- **RLS:** On sensitive tables (admin, feedback). Not on everything
- **Token system:** Client-side awarding is fine. Simple Supabase insert
- **Testing:** Golden set tests must pass. No full CI pipeline required
- **Auth:** Guest-first. Email auth when Sprint 4 arrives
- **Audit logging:** Already exists, keep it

What triggers upgrade to Level C:
- Returning players > 50/week
- Any sign of token abuse
- Revenue features going live

### 4. Scope Creep Prevention

Before adding any task to an active sprint:
1. Does this help finish the current Definition of Done?
2. If no, does it block the next sprint?
3. If no → Parking Lot. No exceptions.

### 5. Ship-to-Player Rule

Every sprint must include at least one thing a player can see or feel. No pure-infrastructure sprints.

- Sprint 1: SEO pages + hint improvements (player-visible)
- Sprint 2: Context algorithm (invisible) + debug view (admin-visible) — acceptable because Sprint 1 was player-heavy
- Sprint 3: Overtime mode + token balance + rare flair (player-visible)
- Sprint 4: Auth + session save (player-visible)

---

## Working With Claude

### How to Start a Sprint

When you're ready to begin Sprint 1, open Claude Code and say:

```
Let's start Sprint 1. Begin with T-101: Design the player page template.
Reference docs/ROADMAP.md for the full task list.
```

Claude will read the roadmap, understand the task, and begin implementation.

### Daily Workflow Pattern

**Best results come from focused, task-by-task sessions:**

1. **Pick one task** from the active sprint (by ID)
2. **Tell Claude the task ID and any decisions** you've made
3. **Let Claude implement**, then review the output
4. **Test it** (run the dev server, check the page, verify behavior)
5. **Move to the next task** or call it a day

Example session:
```
"Work on T-102. Build the /players/[slug] route.
Use ISR with 1-hour revalidation.
Pull data from all-concepts.json.
Include teams, years active, era, and key teammates."
```

### What Claude Can Do Autonomously

Give Claude a task ID and it will:
- Read the relevant source files
- Implement the feature
- Write tests if appropriate
- Run the build to verify nothing breaks

### What Requires Your Decision

Claude will ask you (or you should tell Claude upfront) about:
- **Design choices:** What goes on the player page? What's the hint reveal order?
- **Copy/tone:** What does "deep cut" feedback say? What's the share CTA?
- **Weight tuning:** How much should context signals influence rankings?
- **Data decisions:** Which 50 players get pages first? What's "rare"?
- **Promotion from parking lot:** Only you decide what gets promoted

### Task Handoff Format

When giving Claude a task, this format works well:

```
Task: [ID from roadmap]
Context: [Any decisions you've made or preferences]
Constraints: [Anything to avoid or be careful about]
Done when: [How you'll know it's finished]
```

Example:
```
Task: T-201 - Persist hints in localStorage
Context: Hints currently reset on refresh. Store them keyed by puzzle number.
Constraints: Don't change the hint generation logic, just the persistence.
Done when: I can refresh the page mid-game and see my previous hints.
```

### Sprint Kickoff Checklist

Before starting each sprint:
- [ ] Read the Definition of Done for the sprint
- [ ] Review all task descriptions
- [ ] Make any product decisions marked as "You" owner
- [ ] Tell Claude: "Starting Sprint X. Here are my decisions for the You-owned tasks: ..."

### When to Use Codex vs Claude Code

| Use Claude Code (interactive) for: | Use Codex (batch) for: |
|-------------------------------------|------------------------|
| Feature implementation | Bulk data operations |
| Bug investigation | Ranking recomputation |
| Code review and refactoring | Large-scale enrichment |
| Design decisions and planning | Migration scripts |
| Quick fixes and iteration | Overnight jobs |

### Session Tips

- **Start fresh each day.** Don't assume Claude remembers yesterday's session
- **Reference the roadmap.** "See T-402 in docs/ROADMAP.md" gives Claude full context
- **One task at a time.** Finish T-101 before starting T-102. Resist parallelism
- **Commit after each task.** Small, frequent commits. Use `/commit`
- **If stuck, say so.** "I'm not sure about X, what do you recommend?" works well

---

## Quick Reference

### Sprint Status

| Sprint | Focus | Status | Target End |
|--------|-------|--------|-----------|
| Sprint 1 | Growth + Player Polish | **ACTIVE** | 2026-02-25 |
| Sprint 1.5 | Proximo Sports Rebrand | Planned | 2026-02-28 |
| Sprint 2 | Context + Data Health | Planned | ~2026-03-11 |
| Sprint 3 | Overtime + Progression | Planned | ~2026-03-25 |
| Sprint 4 | Auth + Persistence | Planned | ~2026-04-08 |
| Sprint 5+ | Hardening + Sustainability | Planned | When scale justifies |

### Owner Key

| Owner | Who | Handles |
|-------|-----|---------|
| You | Cory | Product decisions, copy, weight tuning, testing |
| Claude | Claude Code | Implementation, specs, code, automation |
| Codex | Codex (batch) | Heavy data jobs, bulk operations |

### Key Files

| Document | Purpose |
|----------|---------|
| `docs/ROADMAP.md` | This file |
| `docs/recall_spec.md` | Product specification |
| `docs/LAUNCH-GUARD.md` | Pre-launch legal & data compliance checklist |
| `docs/REBRAND-IMPLEMENTATION-GUIDE.md` | Sprint 1.5 rebrand step-by-step guide |
| `lib/similarity.ts` | Ranking engine |
| `lib/contextual-hints.ts` | Hint generation |
| `lib/puzzle-generator.ts` | Daily puzzle logic |
| `public/data/concepts/all-concepts.json` | All concept data |

---

## Appendix: Known Technical Debt

| Item | Severity | Sprint | Status |
|------|----------|--------|--------|
| `team_history` / `games_played` / `seasons_played` missing on 677/731 athletes | High | Sprint 1 (T-125–T-129) | **Overnight job ready** |
| 259 athletes with `is_guessable=false` — audit incomplete | Medium | Sprint 1 (T-301) | Partial (was 135, now 259 true-false after normalization) |
| Teammate relationships not re-validated after season data | Medium | Sprint 1 (T-127) | TODO |
| Lint baseline: 98 errors / 53 warnings | Low | Sprint 2 debt pass | Pre-existing |
| Ranking weight changelog not documented | Low | Sprint 2 | TODO |
| Wade/Bosh teammate validation pending | Medium | Sprint 2 (T-407) | TODO |
| Temp test scripts (check for remaining after T-303 partial) | Low | Sprint 1 (T-303) | Partial |
| `.find()` scored one team per pair: 7,244 multi-team pairs, 8,346 seasons recovered | High | Unscheduled | **Fixed and promoted 2026-08-17** |
| 12 concepts held another player's `nba_player_id` | Medium | Unscheduled | **Fixed 2026-08-17** (2 batches) |
| `years_active`: 2,154/2,960 athletes had a wrong or missing span; 143 retired players read as active | High | Unscheduled | **Derived and applied 2026-08-17** |
| Duplicate concepts: `steve-smith` / `steven-smith` are one player | Low | Unscheduled | Found 2026-08-17, logged, not resolved |
| Game-log-cache vs roster-ledger disagreement leaves 133/491 sampled pairs blocked despite a correct `years_active` | Medium | Unscheduled | **Found 2026-08-17**, see `data/field-ownership.json` → `known_issues` |
| `calculateEraOverlap` returns 0 width for any single-season career, blocking 358/491 sampled pairs regardless of data quality | Medium | Unscheduled | **Found 2026-08-17**, formula defect in `similarity.ts`, not a data issue |

### P7 (recency weighting) — UNQUANTIFIED, not deferred

P7 was opened on the belief that recent bench players outrank legends, evidenced by
"Wade ranks 60th for LeBron". That number came from a faulty probe. Measured through the
path that actually scores, Wade ranks **7th before the teammate rebuild and 10th after** —
never outside the top 20.

The recency spread that motivated P7 lives in `signals.teammate_score`, which is a
**display field that contributes nothing to ranking**. Significance weighting (playoff games,
championships, same rookie year) was designed, built and measured: it changed **0 of 1,552**
teammate ranks, and would have caused **11.3% pathological order inversions** if it had been
wired — burying Sam Mitchell (500 games with Garnett) under James Posey (63 games, one ring).

**There is no measured recency defect in the ranking path.** Do not carry "recent bench players
outrank legends" as a known live defect until it has been measured through `teammateBase +
seasons * teammatePerSeason`. The validated champion-by-season table (1946-47..2024-25) is
retained as reference data — see `data/field-ownership.json` → `reference_data`. Do not rebuild it.

### Teammate data integrity chain, closed 2026-08-17

Four defects found and fixed in sequence, each surfaced by the fix before it:
`.find()` scoring one team per multi-team pair → 6 concepts holding another
player's `nba_player_id` (found because they had zero teammates) → 6 more of the
same (found by auditing every concept, not just the reported six) → `years_active`
truncated to a player's final stint, silently vetoing real teammate records via
the era-overlap guard.

Two residual, smaller issues were found while measuring the last of these and are
**not fixed** — they are cross-source disagreements and a scoring-formula edge
case, not data the derivation owns. See `known_issues` in
`data/field-ownership.json`. Neither blocks the naming track.
