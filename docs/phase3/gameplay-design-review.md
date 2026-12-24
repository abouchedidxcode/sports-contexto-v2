# Connected 7: gameplay design review

## Task
Independent Senior Game Designer / Product Critic review of the Phase 3 "Connected 7" concept for Proximo Hoops. Read-only: no tracked files changed. Inputs read: `docs/GAME_DESIGN.md`, `docs/PHASE2_SPEC.md`, `docs/phase2/scoring-sim-report.md`, `engine/explain.ts`, `engine/hints.ts`, `engine/scoring.ts`, `components/arcade/{TitleScreen,RoundClear,Hud}.tsx`, and the Phase 2 screenshots (`m-4-play.png`, `e2e-title-390x844.png`). Any player/team examples below are illustrative. Per `.claude/rules/nba-fact-verification.md`, every relationship string in the product must be generated from the roster ledger and `team_history`, never hand-authored.

## Verdict
**Build it, but not as a strict chain, and not as the brief states it in four places.** The concept is the right evolution: it converts the one weakness the Phase 2 sim documented ("rounds 6 and 7 are hard to remember, not hard to reason about") into the game's identity. The core move (carryover link as a searchable constraint, final network as reward) is strong. It becomes worse than independent players if (a) the chain is strict, (b) links are worded generically ("teammate of X"), (c) the link badge is missing so the clue cannot be played, or (d) the Phase 2 generator constraints are carried over unchanged (they contradict the concept, see item 12 below).

Where I disagree with the brief:
1. **Strict chain.** Wrong. It structurally withholds information from exactly the obscure rounds. Use a graph (item 1).
2. **"Never start blind" is false for round 1.** Nothing is solved yet. Round 1 needs an explicit opening clue (item 4).
3. **Cold start = "at least one informed opening guess" is too weak a bar.** One link member at rank 900 passes it and is useless. It needs numeric gates (item 4).
4. **A per-round "connection insight" scoring bonus.** Do not build it (item 6).
5. **Progressive multi-link reveal** is good, but cap at two links and give it a rule, not a click tax (item 2).
6. **The Phase 2 band names and diversity rules conflict with Connected.** They must be redefined, not inherited (items 4 and 11/12).

## Recommendations

### 1. Graph with a spine, not a strict chain
**Decision: "spine + chords".** Every round k >= 2 has one required primary link to ANY earlier player; rounds 4-7 may carry one chord (second link) to a different earlier player. The generator, not the player, decides which anchor, always server-side and deterministic (never adapted to how the player is doing, so the daily stays identical for everyone and shareable).

Why not strict chain: the difficulty ladder makes N-1 a role player or deep cut for the late rounds, so a strict chain asks you to deduce a deep cut from another obscure player's weak edge. Information drops precisely when it should rise. A graph lets round 7 anchor to the superstar solved in round 1 or 2, whose teammates are numerous and well documented, via a narrow stint. That is how "more obscure means more useful clues" is achieved by construction: obscure players are teammates of famous ones, famous players are the best anchors.

Why not a free-for-all graph: readability. Rules that keep it legible:
- Rounds 2-3 prefer the immediately previous player as anchor (reads as a path early, easy to learn).
- No anchor serves more than 3 edges (stops a LeBron-hub network).
- Total shown edges 8-9, at most 2 per round. The final board can additionally show up to 3 "bonus" edges (item 7), capped.
- Passed players still anchor (item 5).

### 2. Carryover clue: wording, structure, count
**Structure (one compact card, 3 lines max):**
1. Anchor: mini jersey in the anchor's franchise colors + name + its round number ("#2 Kobe Bryant"). Reuses the board node so the clue visibly "comes from" the board.
2. Relationship line at **stint level**, the narrowest true qualifier, generated from data:
   - teammate: "Shared a roster with X: Lakers 2004-08" (use "shared a roster", not "played with": the ledger is season granularity and a one-season overlap may never have shared the floor)
   - college: "Played at X's school: Duke"
   - country: "From X's country: Serbia" (never for USA)
   - rookie class: "Entered the league in X's rookie class: 2003" (secondary only)
   - family: "Brother of X" (see item 11)
   - honor: "Also a Defensive Player of the Year like X" (secondary only)
   - franchise: "Wore X's franchise colors: Pistons, different era" (secondary only)
3. Free context chip (era and position group): only if not already implied by line 2. A teammate link with years already implies era; then show position group only.

The single biggest quality lever is stint-level specificity. "Teammate of LeBron" has hundreds of members; "Shared a roster with LeBron: Heat 2010-14" is a few dozen. The generator must choose the most narrowing true stint, not the longest.

**Link count:** 1 required, 2nd optional. Never 3 (reading overload, and the intersection of three sets is just a lookup).
Link 2 reveal rule (progressive, but not a click tax):
| Round | Link 1 | Link 2 |
|---|---|---|
| 1 | none (opening clue, item 4) | none |
| 2-3 | at start | none |
| 4-5 | at start | auto-unlocks after the 3rd guess ("NEW LINK"), free |
| 6-7 | at start | at start |
Rationale: a "tap to reveal" free link would be tapped by everyone and mean nothing. Auto-unlock after 3 guesses is the scaffold that makes the game help you as you struggle; rounds 6-7 show both because more information is the whole promise there. Both unlock states derive from guess count, so resume/leave-and-return is trivially consistent. Tunable after playtest.

After the first guess, collapse the card to one sticky line ("LINK 1: Heat 2010-14 roster with X"; tap to expand) so the input and feed keep the screen. Phase 2 mobile play already spends about 480 of 720 px above the fold on banner + three buttons + HUD (`m-4-play.png`); the carryover card and board will not fit unless the play-screen header shrinks to one 48 px strip. This is a required change, not polish.

### 3. Carryover and the similarity engine
- **Do not alter the ranking engine.** Rank stays similarity to the answer. Changing ranking is an approval-gate item and unnecessary.
- **Add a server-side `fitsLink(guess, link)` overlay** computed from the same tables the generator used. Add a gold **FITS LINK 1 / FITS LINK 2 / FITS BOTH** badge (anchor's mini jersey plus the relation icon) on any guess that satisfies a link. The answer always fits all its links (test this).
- Badge wording is about the anchor; existing reason chips remain about the answer. Keep them visually distinct (badge = ribbon at row edge with the anchor jersey; chips = text pills) so players do not confuse "teammate of Kobe" (clue) with "teammates: Lakers 2004-08" (to the mystery player).
- Do not highlight by changing rank color. Rank is rank; link fit is a separate axis. A guess can fit the link and be rank 300, which is information ("right pool, wrong person") and teaches the game.
- Absence of badge is the negative signal. Do not print "no link" on every row (reading overload). Add one feed filter, "Fits link (n)", for review.
- **Never filter autocomplete to link members and never offer a "show linked players" list.** That deletes the recall skill the game is about.
- Add a hover/tap explanation on the badge for new players (one line: "This player also fits the clue").
- FITS BOTH is the moment of "I made a connection": give it a small static gold frame and one calm sound. No flashing.

### 4. Difficulty, information, cold start
**Reframe difficulty as two axes.** Recall (how famous is the answer) rises with the round. Information (how much the carryover narrows) rises with the round too. The ramp the player should feel is *reasoning depth*: rounds 2-3 one direct link to a famous player; 4-5 a narrower pool with less famous members; 6-7 two links where the answer is the intersection. Expect mean guess counts to be flat or slightly falling rather than rising (the Phase 2 sim already showed flat deduction difficulty). That is acceptable and is what the owner asked for; do not "fix" it by withholding clues. Do protect the *feeling* of a ramp with labels, board, and base points.

**Round labels must describe the player truthfully.** Use the owner's ladder: SUPERSTAR, STAR, ALL-STAR, STARTER, ROLE PLAYER, DEEP CUT, FINAL BOSS. The tier label is itself a free clue (good: info grows). But a label must be factual: "ALL-STAR" only if `honors.allStar > 0` and honors are known. Otherwise relabel from data. Phase 2 labeled the easiest player "ROOKIE", which already read wrongly; retire it.

**Round 1 has no carryover.** Give it an "Opening clue" in the same card slot: free era/position context (the current hint 1 content), free. The card is never empty and the layout never changes. A superstar needs little more.

**Per-round link gates (generator rejects candidates that fail; same gate style as the Phase 2 fairness gate):**
- Cold start gate, per link: the set of players satisfying the link has between 4 and about 120 members (below 4 is a gimme; above 120 is "name any teammate of a legend"); at least 3 members are "recognizable" (existing fame band); the best link member ranks <= 120 against the answer (three-point line or better) and at least 3 members rank <= 400. This is the engine-integrated version of "can make an informed opening guess": a link guess actually lands warm.
- Intersection gate for two-link rounds: set size 3 to about 25. Below 3 is a gimme; also require the best intersection member to be recognizable.
- Edge quality floor for a primary link: teammate with >= 2 shared seasons on one franchise (1 season only as secondary); college; country (non-USA); family only per item 11. Never primary: rookie class alone, franchise alone, honors alone, "multiple-time champion" (no title-year data; counts only).
- Hint non-redundancy (item 5) still holds for the answer.

**Weak-link round 7 policy:**
1. Reject and resample (default). The final boss pool is tier 3 players passing the fairness gate; require >= 2 edges passing gates, one of them to a player from rounds 1-3.
2. If a deep cut has only one acceptable edge, allow it only with compensation: free hints 1 and 2 precomputed into the round, shown as a "Scouting report" with no cost. Tag this in the sim so the free-hint rate stays low (< 10% of chains).
3. Never ship a round whose only link is franchise/rookie-class/honors.

### 5. Hints, guesses, pass
- **Carryover is free and never discounted.** It is a map, not a hint. It must not change efficiency math.
- **Hints (4, paid 12% each, one free after 5 guesses) stay**, but the hint generator takes an exclusion set: any fact kind and anchor already shown by a link is excluded. Today `signatureFacts` can emit "Spent N seasons as a teammate of X" as the Signature hint, which would restate Link 1 verbatim and make the paid hint worthless. Hint 1 ("Era and role") for a teammate link is mostly implied by the stint years, so hint 1 should drop to position and body/role facts in that case. Add a test: no hint restates a shown link.
- **Free nudge stays at 5 guesses.** Timeline for the player who is stuck: guess 0 link 1, guess 3 link 2 (rounds 4-5), guess 5 free hint, paid hints any time. Do not add more timers.
- **Unlimited guesses remain.** The existing sim recommendation (answer reveal after about 60 guesses, scoring 0 as a pass) should be adopted. A link badge shrinks the brute-force set to the link members, so the cap matters more, not less.
- **Pass:** answer revealed with the "why it connects" panel, 0 points, node marked PASSED (grey outline, name visible), and the node still serves as an anchor. The chain never breaks and never depends on performance. A passed player is information the player is given for free; it cannot be farmed (0 points, and later rounds are independent of how you got there).

### 6. Scoring
**Keep `base x efficiency` unchanged. Add no insight bonus.** Reasons:
- "Connection insight" is unverifiable. The only observable is "guess fitted a link", and that is gameable by guessing any teammate of the anchor, which is exactly the cheap enumeration the badge enables.
- A chain bonus tied to speed rewards luck on link-heavy rounds.
- The simplest honest measure is non-scored: show **Links found: n of m** (rounds where you named a link-fitting player before the answer) on the postgame board and share card. Players see their insight without us pricing it.
If the owner insists on one bonus: a flat **FULL CHAIN +300** for 7/7 solved with no passes. It cannot be farmed beyond the existing per-round scoring and rewards finishing the network. Do not ship it before the sim.
**Required before launch:** extend `engine/eval/scoring-sim.ts` with a link-aware "linker" archetype (starts with fitting players). Expected guesses per round will fall, so grade thresholds (currently 1,500 / 2,500 / 3,300 / 3,600 / 4,100, already known to be uncalibrated) will shift upward. Recalibrate grades from that sim; do not change the formula first.

### 7. Round transition flow
1. **Solve moment (about 2 seconds, skippable):** the jersey reveal and count-up already in `RoundClear`. Static stars only.
2. **WHY THEY CONNECT:** a small two-node diagram: anchor jersey -- relation icon -- new player jersey, with the evidence line from the data (same string as the clue, now resolved). If link 2 existed, draw both. Add up to 2 **bonus connections** ("Also: shared a draft class with #3") that the player did not need but can now discover. This is the "I got smarter" payoff, and it teaches transferable facts for later rounds.
3. **NEXT UP:** the next carryover card rendered live, with the mystery silhouette: "Up next: a Spurs teammate of #2..." (identical component to the round screen, so no second reading cost). Primary button: CONTINUE.
4. **Review:** tapping any solved node on the board (anytime, including mid-round) opens a read-only bottom sheet: jersey, name, relation evidence, guesses, points. It never changes round state and returns focus to the guess input. A "See network so far" action opens the board full-screen.
5. Passed rounds use the same flow with "Next time" copy (the Phase 2 copy is fine) and still show the connection.
All copy stays inside the language rules (warmer/closer/farther, never wrong/invalid/failed/incorrect/game over).

### 8. Progress board and final network
**In play (mobile, always visible, one row):** seven nodes in a single row inside the HUD plate, replacing the current pips. About 40 px visual jersey with a 44 px hit target (7 x 44 + 6 gaps of 8 = 356 px fits in the 390 px viewport with 16 px gutters). Node states: solved (franchise colors + 3-4 letter surname), passed (grey outline + surname), current (static gold outline), ahead (dark "?" silhouette with its tier as tiny text, which is the free difficulty clue). Links drawn as arcs above the row (max two arc heights; chords like 5 to 2 arc over). The current round's anchor nodes get a gold ring so the carryover card visibly points at the board. No animated flashing; arcs draw once, then rest.
**On desktop (>= 1024 px):** same row at the top; optionally a vertical board as a side column. Do not build a second layout for tablet.

**Final network board:** fixed slot layout by round number (so the shape is predictable and shareable): a zigzag across two rows (1-3-5-7 top, 2-4-6 bottom) or half-court diagram, with edge icons per relation type. Nodes keep outcome color (perfect/clean/steady/long/passed from the existing `shareBucket`). Tap a node or edge to read evidence. Below the graph, always render the **accessible list**: "Kobe Bryant. Shared a roster with Shaquille O'Neal: Lakers 1996-2004." That list is the source of truth for screen readers and for phones where the graph is small; the graph is the delight. Reveal sequence: nodes appear in round order, each edge draws as its target appears (about 4 seconds total, skippable). Add score, grade, links found, total edges.

### 9. Replayability and sharing
Why play another chain: each chain is a different *shape* and *theme*, not just seven new names. Differentiators the generator controls:
- Topology: path-like, hub (one anchor with 3 edges), twin hubs, late-chord. The shape is visible on the final board and in the share card ("Today's shape").
- Link mix: a quota of >= 3 non-teammate edges when data allows (college, country, class, honors, family), so chains do not all read the same.
- Era span and anchor franchise spread.
- Collectible rarity: family links (rare) and DPOY/MVP honor links are "finds". Show a local-only "Link types discovered" tally in Stats (no accounts).
**Share card (spoiler-free):** "Connected 7 #N", score and grade, seven outcome squares in round order (reuse `shareBucket` colors), "Links found 5/9", and the shape glyph (small node-and-edge image with no names or franchise colors). A downloadable PNG of the anonymous network is optional and cheap since the graph is data-driven. No player names, teams or relation specifics in the text.

### 10. Title screen (minimal)
- **Primary (one only, state-dependent):** `PLAY TODAY'S CHAIN` -> `CONTINUE: PLAYER 3 OF 7` (when started) -> `VIEW TODAY'S NETWORK` (when done).
- **Secondary:** `HOW TO PLAY`.
- **Conditional:** `PLAY ANOTHER CHAIN` (unlimited) appears as a third button only after today's chain is done or when an unlimited run is resumable (`RESUME UNLIMITED`). Before that it lives in the existing hamburger menu with Stats.
Keep streak and the disclaimer as non-button text. Update the title art: seven jerseys with connecting lines instead of seven unconnected jerseys. Retire the word "Lineup" in UI copy in favor of "Chain" (the play unit) and "Network" (the postgame). Rewrite the lede to one sentence: "Solve seven NBA players. Each one is connected to someone you already solved."

### 11. Edge-type policy (summarized)
| Type | Primary? | Notes |
|---|---|---|
| Teammate (stint level) | yes, about 60% of edges | needs >= 2 shared seasons for primary; wording "shared a roster" |
| College | yes | small sets (about 5-40); great cold start |
| Country (non-USA) | yes | small sets |
| Family | rounds 5-7 only, max 1 per chain | set size 1-3 is a gimme, so treat it as the reward for obscure players, and surnames leak: run the existing leak check; prefer the descriptor form where the answer's name tokens appear |
| Rookie class (debut year) | secondary only | about 60 players per class, weak |
| Franchise | secondary only | hundreds of members |
| Honor (MVP, DPOY, Finals MVP, 6MOY) | secondary, or primary at star tier | never "champion with X": no title-year data |

### 12. Generator changes the brief does not mention
- **Phase 2 diversity rules must be rewritten.** "No two players with the same primary franchise" and "no same debut decade and position group" contradict teammate edges (teammates share a franchise and an era). Replace with: no franchise primary for more than 2 of 7; no hub over 3 edges; >= 3 relation kinds when data allows; era span <= about 3 decades; >= 2 position groups.
- **Phase 2 bands (R6 LEGEND = pre-1990 historic) are era-incompatible with teammate-dense graphs.** The owner's ladder (superstar to final boss) is era-agnostic and should replace it; era jumps need college/country/honors edges and are rare, which is fine.
- The chain must be built as a constraint search (choose the hardest node first with its best anchors, then fill upward), with a deterministic seed for daily and a sealed token for practice, preserving the rule that the browser never receives an answer, an anchor relation for a not-yet-reached round, or edges beyond what has been unlocked.
- Tests: answer fits all its links; every link string passes the leak check; every edge derives from ledger data; chain reconstructs identically from the seed; leak test on every new endpoint.

## Risks
| Risk | Why it matters | Mitigation |
|---|---|---|
| Repetitive "teammate of" | 60% of edges are teammates; chains feel samey | stint-level wording with team and years; varied grammar per relation kind; non-teammate quota; family/honor finds |
| Superstar hub network | a few stars everywhere, "everyone played with LeBron" | hub cap 3 edges; anchor-diversity rule; prefer narrow stints over famous ones |
| Reading overload | card + hints + note + board crowd the mobile screen | 3-line card, collapse after first guess, max 2 links, hints in a drawer, one-row board, compact play header |
| Difficulty inversion | with 2 links, round 7 may be easier than round 2 | accept by design, but keep reasoning-depth ramp, intersection size >= 3, final boss needs recall of an obscure name; calibrate base points from the sim |
| Roster-lookup game | knowledge shifts from semantic intuition to rosters; casuals lose | engine rank still guides every guess; link is a start, not a filter; free hint and auto-unlock help the stuck player |
| Gimmes | family or tiny sets make the round trivial | set size >= 4, intersection >= 3, family cap |
| Cheap enumeration with the badge | bot guesses only link members | known-set is already public data; 60-guess cap; floor stays 0.25; no insight bonus |
| Stale or wrong fact | a wrong "roster with X" claim destroys trust | ledger-only generation, season-granularity wording, no hand-authored strings, trade-after-cutoff caution in the rule file |
| Pass trauma | passing round 2 makes the chain feel lost | passed node still anchors, full reveal and connection explanation, "Next time" copy |
| Share/spoiler | edges reveal answers | share only shape, outcomes, counts |
| Persistence bugs | link 2 unlock, anchors, review sheet across resume | derive unlock from guess count; save edges server-side per round; test leave-and-return |

## Rubric
Score each 1-5 by a playtester; anchors below (3 = acceptable; any 1 blocks release; target average >= 4, no criterion < 3).
| Criterion | 1 | 3 | 5 |
|---|---|---|---|
| Clarity | Tester cannot say what the carryover card means after 2 rounds | Explains link and goal after round 1 with one re-read of How to play | Needs no instructions; first-guess uses the link unprompted |
| Feedback quality | Badge and chips confused; rank meaning unclear | Understands rank and badge, occasionally mixes badge vs chip | Correctly distinguishes badge (anchor) from chips (answer) and uses FITS BOTH as a signal |
| Progression | Rounds feel identical or arbitrary | Notices rising difficulty and growing links | Can describe how each round differed and feels the ramp without it being announced |
| Difficulty | Most rounds stall (> 25 guesses) or are gimmes (<= 2) for the matched persona | Median 4-15 guesses, one or two rounds off target | All rounds land the target window per persona; no persona stalls without a visible next step |
| Discovery | Reveals feel like data dumps | One or two "I did not know that" moments | Multiple connections learned that tester repeats unprompted; asks to see the network again |
| Visual quality | Overlap, clipping, illegible, flashing | Readable, minor crowding on mobile | Cohesive arcade look, board and arcs legible at 390 px, calm motion, input never covered |
| Replayability | Would not play a second chain | Would play one more | Compares chains, wants the next one and shares it |
| Basketball authenticity | Any verifiably wrong link or phrase a fan would call out | Facts right, wording occasionally stiff | Fan nods at every link; relationship phrases sound like how fans talk |
| Mobile | Board or card unusable at 390 x 844 | Usable with scrolling, taps under 44 px | One-thumb play, no horizontal scroll, keyboard never hides the card line |
| Fun | Tester disengages or frustrated | Pleasant, finished | Audible reactions at reveal, "one more" impulse |
Add two pass/fail gates: **cold start** (every round: tester can name an informed first guess within 20 seconds of seeing the card) and **language** (no forbidden words in any state).

## Playtest protocol
Run on `claude/proximo-phase3-connected7`, 390 x 844 and 1280 x 800, with screen recording and a think-aloud. Log per round: time to first guess, guesses, hints used, link badges seen, confusion events, observer notes. Do not coach.
1. **First-time player (no instructions beyond the title).** Provide a casual fan. Observe: do they open How to play, do they understand the card, do they use the link in guess 1 of round 2. Pass: finishes round 2 without help; can explain the card in their own words. Fail signals: ignores the card; confuses badge and chips.
2. **NBA superfan.** Observe boredom or gimmes: do rounds 6-7 resolve in <= 3 guesses; do they say links feel obvious or repetitive; do they challenge any fact. Pass: some friction in rounds 6-7, zero factual objections; if gimmes, tighten set-size gates.
3. **Many guesses and hints.** Persona: struggling player, 15+ guesses and all four hints in some rounds. Observe: link 2 unlock at guess 3, free hint at guess 5, redundancy between hints and links, pass behavior, the 60-guess cap. Pass: no hint repeats a link; pass leaves the chain intact and the node still anchors.
4. **Leave and return.** Close the tab mid-round-3 (after 4 guesses) and mid-network-view; return after 10 minutes and next day (daily rolls over). Observe: board, links, unlocked link 2, guess feed, hints used, and that review sheets still work; the previous day's incomplete chain behavior. Pass: exact state restored, no answer leaked on reload.
5. **Mobile.** iPhone-class and small Android, portrait; also landscape once. Observe: above-fold budget (card + board + input), tap targets, arc legibility, keyboard overlay, one-hand reach, scroll behavior in the review sheet and final board. Pass: input and sticky link line always visible with keyboard open.
6. **Second chain after the first.** Immediately play a different chain (unlimited). Observe: does it feel different (shape, link mix), repeated wording, desire to continue, understanding of "Links found", share card use. Pass: tester can name one difference; no verbatim-repeated clue phrasing for the same relation in a chain.
Gate for shipping: every scenario passes; rubric average >= 4 across at least 5 testers; no criterion average < 3; zero forbidden-word occurrences; no answer leak.

## Open questions for the owner
1. Round 1 has no link. Is an "Opening clue" (free era/position context) acceptable, or do you want a different mechanic, such as starting from a pair?
2. Are you open to the graph (spine + chords) instead of a strict chain? This is the single biggest decision; everything else depends on it.
3. Naming: retire "Lineup" for "Connected 7" (mode), "Chain" (a playthrough), "Network" (the postgame board)?
4. Round labels as the superstar-to-final-boss ladder (factual and data-derived) instead of ROOKIE...FINAL BOSS?
5. Family links as rare collectible rewards in rounds 5-7, accepting that they are near-gimmes?
6. Do you accept no insight bonus at launch and a non-scored "Links found" stat, with FULL CHAIN +300 as the only candidate?
7. Is a 60-guess cap (answer revealed, scored as pass) acceptable, per the Phase 2 sim recommendation?
8. Link 2 timing: auto-unlock after guess 3 in rounds 4-5, immediate in rounds 6-7. Is this the progressive reveal you meant?
9. Should the daily chain publish its "shape" (hub, path) on the title, or stay a surprise until the end?
10. Are you willing to rebase grade thresholds after the link-aware sim, since the current thresholds were never calibrated against real play?
