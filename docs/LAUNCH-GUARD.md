# Launch Guard: Legal & Data Compliance Checklist

> **Purpose:** Pre-launch risk mitigation for Proximo Hoops domain launch
> **Last Updated:** 2026-02-12
> **Status:** Required before DNS cutover to production domain

---

## Executive Summary

**Core Risk:** Using Basketball Reference scraped data + NBA Stats API data in a product with ~3,000 player pages could be interpreted as a "comprehensive sports database" under NBA.com and Basketball Reference Terms of Service, especially once monetized.

**Mitigation Strategy:** Position as editorial puzzle game (not stats database) + add substantial original value + transparent attribution + prepare data source migration path.

**Risk Level:**
- **Free product, current state:** LOW-MEDIUM (manageable)
- **With ads/monetization, no changes:** MEDIUM-HIGH (requires mitigation)
- **With licensed data or heavy value-add:** LOW (defensible)

---

## Pre-Launch Checklist (Before Domain Goes Live)

### Critical Path (Complete Before DNS Cutover)

- [ ] **1. Data Attribution Page**
  - **What:** `/legal/data-sources` page in footer
  - **Content:**
    - "Player statistics compiled from publicly available sources"
    - "Career data sourced from Basketball Reference, Wikipedia, and public APIs"
    - "Proximo Hoops is not affiliated with or endorsed by the NBA, Basketball Reference, or any team/league"
    - Link to contact email for data questions
  - **Owner:** Claude (implementation) + You (copy review)
  - **Task ID:** T-311
  - **Why:** Transparency reduces "bad actor" perception. Shows good faith.

- [ ] **2. Add Original Value to Player Pages**
  - **What:** Transform player pages from "stats display" to "puzzle context"
  - **Add to each player page:**
    - **"Notable Guesses"** - Show which puzzles this player was a top guess for
    - **"Semantic Neighbors"** - "Players similar to X in our puzzle universe"
    - **"Era Context"** - "Played during the [era name] era alongside [teammates]"
    - **"Puzzle Hints"** - "If guessing X, try: [related concepts]"
    - **"Fan Knowledge Score"** - Popularity tier (S/A/B/C/D) with explanation
  - **Owner:** Claude
  - **Task ID:** T-312
  - **Why:** Makes pages transformative/editorial, not just data aggregation. Supports "substantial original value" defense.

- [ ] **3. Minimize Raw Basketball Reference Stats**
  - **What:** Reduce detailed per-season stats on player pages
  - **Keep:**
    - Team history (chronological list of teams)
    - Years active (career span)
    - Position, height, college (basic bio)
    - Awards/achievements (All-Star, MVP, championships)
  - **Remove/De-emphasize:**
    - Per-season PPG/RPG/APG tables
    - Advanced stats (PER, Win Shares, etc.)
    - Game logs
    - Detailed shooting percentages
  - **Owner:** Claude
  - **Task ID:** T-313
  - **Why:** Reduces "comprehensive database" footprint. Stats aren't core to puzzle experience anyway.

- [ ] **4. Implement Takedown Contact Process**
  - **What:** Clear path for rights holders to contact you
  - **Add to footer:** "Data Inquiries: [email protected]"
  - **Create `/legal/contact` page** with takedown request form
  - **Document internal process:**
    1. Receive takedown request
    2. Assess scope (specific player? all BR data? NBA API data?)
    3. Remove/swap data source for affected records
    4. Respond within 48 hours
  - **Owner:** You (email setup) + Claude (page implementation)
  - **Task ID:** T-314
  - **Why:** Shows responsiveness. De-escalates potential conflicts. Fast response = less likely to escalate to legal action.

---

## Nice-to-Have (Recommended Before Launch)

- [ ] **5. Add "How We Build Puzzles" Transparency Page**
  - **What:** `/about/how-it-works` explaining semantic similarity, data sources, puzzle generation
  - **Why:** Educational framing. Positions as tech/AI project, not sports media business.
  - **Owner:** You (content) + Claude (implementation)

- [ ] **6. Audit Player Page Content**
  - **What:** Spot-check 20 random player pages for:
    - No official NBA/team logos (already handled by 8-bit design)
    - No copyrighted headshots
    - Original value sections populated correctly
    - Attribution links present
  - **Owner:** You
  - **Tool:** Open `/players/[random-slug]` in browser, verify visually

- [ ] **7. Document Data Lineage**
  - **What:** Internal doc tracking which fields come from which sources
  - **Example:**
    - `teams` → Basketball Reference scraper
    - `years_active` → Basketball Reference scraper
    - `wikipedia_pageviews` → Wikipedia API (legitimate)
    - `embeddings` → Generated in-house (original work)
    - `achievements` → Manually curated + BR cross-reference
  - **Owner:** Claude (generate from scripts)
  - **Why:** If you need to swap sources quickly, you know exactly what to replace.

---

## Post-Launch Monitoring

### Week 1-4 After Launch

- [ ] Monitor Google Search Console for manual actions/warnings
- [ ] Check domain registrar email for any DMCA/takedown notices
- [ ] Watch for 403/blocked responses from BR or NBA Stats API
- [ ] Track any unusual traffic spikes (could indicate bot detection)

### Monthly Review

- [ ] Review analytics for player page traffic vs puzzle traffic (should be 80%+ puzzle)
- [ ] Check for any user-reported data inaccuracies (could indicate source changes)
- [ ] Audit data freshness (stale data = less "comprehensive database" perception)

---

## Pre-Monetization Checklist (Before Ads/Premium/Sponsorship)

**Do NOT enable monetization until these are complete:**

- [ ] **Decision: Data Source Strategy**
  - [ ] Option A: Stay with current sources + maximize original value
  - [ ] Option B: Switch to licensed data provider (SportsData.io, NatStat)
  - [ ] Option C: Hybrid (free tier = current, premium = licensed)
  - **Task ID:** T-902

- [ ] **Get Quotes from Licensed Providers**
  - [ ] SportsData.io - NBA package pricing
  - [ ] NatStat.com - Basketball Reference alternative
  - [ ] Sportradar - Premium option (likely too expensive)
  - **Expected cost:** $200-500/month for SportsData.io
  - **Task ID:** T-901

- [ ] **If Staying with Current Sources:**
  - [ ] Add even MORE original value (user-generated hints, community trivia, AI-generated comparisons)
  - [ ] Reduce BR footprint further (minimal stats, max context)
  - [ ] Consult IP attorney on transformative use doctrine (budget: $500-1500)
  - [ ] Task ID: T-903, T-904

- [ ] **If Switching to Licensed Data:**
  - [ ] Implement API integration (SportsData.io or chosen provider)
  - [ ] Migrate existing data or run parallel systems during transition
  - [ ] Update attribution to cite licensed provider
  - [ ] Test for data quality/completeness vs current sources
  - [ ] Task ID: T-903

- [ ] **Review Ad Network Policies**
  - [ ] Google AdSense: Verify "substantial original value" requirement met
  - [ ] No scraped content policy: Ensure player pages qualify as editorial
  - [ ] Test ad approval with 5-10 pages before full rollout

---

## Known Risk Factors (Current State)

### HIGH RISK (requires mitigation before monetization):

1. **Basketball Reference Scraping for Commercial Use**
   - BR ToS: "Most of our data comes from third parties who sell the data to us. As part of our agreements with them we can not provide the data available as a download on the site."
   - Your use: ~3,000 player pages with BR-sourced career stats
   - Mitigation: Minimize stats (T-313), add original value (T-312), or switch to licensed data (T-901-903)

2. **NBA Stats API Unofficial Endpoints**
   - No official license or terms for `stats.nba.com` endpoints
   - Your use: Enrichment scripts build dataset from unofficial API
   - Mitigation: Data is pre-computed (not proxied), substantial transformation via semantic engine, add original value

### MEDIUM RISK (monitor, mitigate if contacted):

3. **"Comprehensive Database" Interpretation**
   - NBA.com ToS restricts "regularly updated comprehensive stats database" for commercial use
   - Your situation: 3,000 player pages could be seen as comprehensive, BUT:
     - Core product is daily puzzle (not database)
     - Data is relatively static (not "regularly updated" live stats)
     - Value is in game mechanic, not stats
   - Mitigation: Emphasize puzzle in SEO, minimize stats, add original content

### LOW RISK (acceptable as-is):

4. **Wikipedia API**
   - Completely legitimate use of official API
   - PageView data is public and unrestricted
   - No action needed

5. **Semantic Embeddings**
   - Original work, generated in-house
   - Core IP of the product
   - No concerns

6. **8-Bit Aesthetic (No Official Imagery)**
   - Already mitigating trademark/logo risk
   - Continue avoiding official headshots, logos, wordmarks

---

## Quick Decision Guide

### Should I launch with current data sources?

**YES, if:**
- Product stays free (no ads/premium) for first 3-6 months
- You complete T-311 through T-314 (attribution, value-add, takedown process)
- You monitor for any contact from rights holders
- You're prepared to switch data sources if needed

**WAIT, if:**
- You plan to monetize immediately
- You're uncomfortable with legal ambiguity
- You have budget for licensed data now ($200-500/month)

### Should I switch to licensed data before launch?

**YES, if:**
- You plan to monetize within 3 months of launch
- You have recurring budget for data ($200-500/month)
- You want zero legal risk
- You plan to scale aggressively (ads, marketing, press)

**NO (stay with current), if:**
- Product is free for foreseeable future
- You're comfortable with low-medium risk + monitoring
- You'll pivot to licensed data when revenue justifies cost
- You complete all mitigation tasks (T-311-314)

---

## Fallback Plan (If Contacted by Rights Holder)

### If Basketball Reference Contacts You:

1. **Immediate response** (within 24 hours):
   - Acknowledge receipt
   - Express willingness to comply
   - Ask for specific scope (all data? specific fields? specific players?)

2. **Options to offer:**
   - Remove detailed stats, keep basic career info (team history, years, awards)
   - Switch to licensed alternative (NatStat.com, as BR recommends)
   - Limit to top 500 players instead of 3,000 (reduce "comprehensive")

3. **Timeline:**
   - Commit to changes within 7 days
   - Execute migration to alternative source within 30 days if needed

### If NBA/Team Contacts You:

1. **Immediate response** (within 24 hours):
   - Same as above
   - Emphasize transformative use (puzzle game, not stats database)

2. **Options to offer:**
   - Switch to licensed NBA data (SportsData.io, Sportradar)
   - Remove NBA branding (already done)
   - Limit scope (fewer players, fewer stats)

3. **Last resort:**
   - Pivot to college basketball or international leagues (if NBA entirely blocks)

---

## Timeline for Sprint 1 Legal Tasks

**Week 1 (T-311, T-312):**
- Day 1-2: Build `/legal/data-sources` page (T-311)
- Day 3-5: Add original value sections to player page template (T-312)
- Day 6-7: Review and test on 20 random player pages

**Week 2 (T-313, T-314, T-315):**
- Day 1-2: Minimize raw stats on player pages (T-313)
- Day 3: Set up takedown contact email and page (T-314)
- Day 4: Document internal takedown process
- Day 5: Final review of LAUNCH-GUARD.md checklist (T-315)
- Day 6-7: Legal readiness review meeting (You + optional advisor)

**Launch Gate:** All P0 tasks (T-311, T-312, T-315) must be DONE before DNS cutover.

---

## Success Criteria

**This checklist is complete when:**

- [ ] All P0 tasks (T-311, T-312, T-315) marked DONE
- [ ] Data attribution page is live and linked in footer
- [ ] Player pages have at least 3 original value sections beyond raw stats
- [ ] Takedown contact process documented and email monitored
- [ ] You can confidently answer: "What makes your player pages different from Basketball Reference?" with 3+ specific points

**Legal risk is acceptably mitigated when:**

- [ ] A reasonable person viewing your player pages sees a **puzzle game context page**, not a **stats database entry**
- [ ] Your data attribution is transparent and claims no official affiliation
- [ ] You can respond to a takedown request within 48 hours with a clear plan
- [ ] You've budgeted for licensed data as a fallback before monetization

---

## Contact & Escalation

**Internal Owner:** Cory Adelson
**Review Frequency:** Weekly during Sprint 1, monthly post-launch
**Escalation Path:** If contacted by rights holder → respond immediately, consult IP attorney if scope is unclear

**Recommended Attorney (if needed):**
- Focus: IP law, SaaS/tech, sports data
- Budget: $500-1500 for ToS review + transformative use opinion
- Only needed if: planning aggressive monetization or received takedown notice

---

## References

- [ROADMAP.md](./ROADMAP.md) - Sprint 1 tasks T-311 through T-315
- [recall_spec.md](./recall_spec.md) - Product positioning as puzzle game (not stats site)
- Basketball Reference ToS: https://www.sports-reference.com/data_use.html
- NBA.com Terms: https://www.nba.com/termsofuse
- ChatGPT Legal Analysis: (see conversation 2026-02-12)

---

**Last Review:** 2026-02-12
**Next Review:** 2026-02-19 (Sprint 1 midpoint)
**Status:** Ready for implementation
