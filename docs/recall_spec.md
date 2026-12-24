# Proximo Hoops

A daily semantic sports puzzle

⸻

## 1. Product Definition

### One-sentence value proposition

A daily NBA puzzle where players guess a hidden athlete by naming anything basketball-related, and every guess gets warmer or colder based on shared sports context.

### Player mental model (5-second understanding)

"There's one NBA player today. I can guess players, teams, cities, colors, awards, or concepts, and I'll see how close I am. Lower number means closer."

### Core promise
- No trivia memorization
- No stat thresholds
- No wrong answers, only distance
- The fun is naming names and probing basketball memory

### Differentiation

**vs Proximo**
Proximo works on general language. This works on a basketball-trained semantic universe where meaning comes from sports culture, not dictionary definitions.

**vs Immaculate Grid**
Immaculate Grid tests correctness under strict rules. This tests intuition and recognition, with no hard fails.

**vs sports trivia**
Trivia asks "do you know the fact." This asks "do you understand the space."

⸻

## 2. Gameplay Loop

### Daily flow
1. Player opens the game
2. Sees: "Proximo Hoops #142"
3. Types any basketball-related guess
4. Receives:
   - a rank (1 = closest)
   - the guess added to their history
5. Repeats until they reach the hidden athlete or stop

### Guess rules
- Any valid concept in the NBA semantic universe is allowed
- There is no incorrect guess, only farther guesses
- Duplicate guesses are blocked

### Feedback model
- Primary signal: rank among all NBA concepts
- Optional secondary signal (future): percentile

### Win condition
- Guessing the hidden athlete (rank #1)
- Game does not force an end, but highlights success

### Streaks
- One solved puzzle per day maintains streak
- Missing a day breaks streak
- No punishment language

### Sharing
- Share card includes:
  - puzzle number
  - number of guesses
  - closest guess rank
- No spoilers in share text

⸻

## 3. Semantic System Architecture (Proximo Core)

### Key principle

Everything exists in one shared semantic embedding space.

Players are not guessing "entities," they are guessing ideas.

⸻

### Concept representation

Every concept is stored as a canonical document and embedded once.

**Example: Athlete document**
"Michael Jordan, NBA shooting guard, Chicago Bulls, red and black uniforms, six championships, 1990s dynasty, competitive, clutch scorer, global icon…"

**Example: Team document**
"Chicago Bulls, NBA franchise, Chicago, red and black colors, 1990s dynasty, Michael Jordan, United Center…"

**Example: City document**
"Chicago, major US city, Midwest, Bulls, cold weather, historic sports city…"

**Example: Color document**
"Red, common basketball uniform color, Bulls, Rockets, aggressive sports branding…"

**Example: Award document**
"MVP award, best player in the NBA season, Michael Jordan, LeBron James, dominance…"

All of these are treated identically by the engine.

⸻

### Embedding strategy (MVP-grade)
- Use a strong sentence-embedding model
- Embed each concept document into a fixed-length vector
- Store vectors in a vector index

### Best practice
- Do not fine-tune initially
- Curate clean text instead
- Consistency of documents matters more than volume

⸻

### Similarity scoring

For each guess:
1. Embed the guessed concept
2. Compute cosine similarity to the hidden athlete vector
3. Rank the similarity against all NBA concept vectors
4. Return the rank to the player

Ranks feel better than raw similarity.

⸻

### League scoping
- NBA day uses only NBA-scoped concepts for ranking
- Non-NBA guesses can exist but rank extremely far
- Soft filtering is preferred to blocking guesses

⸻

## 4. Data Model

### Core entity types (NBA MVP)
- Athlete
- Team
- City
- Color
- Award
- Position
- College
- Era or concept (e.g. "dynasty," "defense")

⸻

### Required fields per entity
- id
- type
- display name
- canonical text document
- alias list (nicknames, abbreviations)
- league (NBA)

⸻

### Alias handling

Autocomplete must resolve:
- "MJ" → Michael Jordan
- "Steph" → Stephen Curry
- "KD" → Kevin Durant
- "LA" → Los Angeles (city) or Lakers (team)

Disambiguation UI is required.

⸻

### Autocomplete rules
- All guesses must be selected from autocomplete
- No free-text submission
- This prevents garbage embeddings and ambiguity

⸻

## 5. Daily Puzzle Generation

### Hidden athlete selection

Daily process:
1. Sample an athlete from the NBA pool
2. Apply guardrails:
   - avoid hyper-obscure deep bench players early
   - avoid repeated answers within a window
   - ensure enough semantic richness

### Soft themes (optional, MVP-safe)

Themes influence weighting but are not required.

Examples:
- "One-team legends"
- "Defense-first stars"
- "Dynasty era players"

Themes:
- are invisible or lightly hinted
- never restrict guesses
- only shift semantic emphasis

⸻

### Guardrails

Avoid:
- players with extremely sparse text
- players with ambiguous naming collisions
- consecutive similar archetypes

⸻

## 6. UX & Feedback Design

### Guess list UI

Each guess shows:
- guessed term
- rank number
- ordered from closest to farthest

### Language guidelines
- "Warmer"
- "Farther"
- "Getting closer"

Never use:
- "Wrong"
- "Invalid"
- "Failed"

⸻

### Visual tone
- neutral colors
- no flashing
- no countdowns
- calm typography

Think puzzle page, not sports app.

⸻

### Share card best practices
- Emoji grid optional but minimal
- No athlete name revealed
- "Solved in X guesses" emphasis

⸻

## 7. MVP Scope Control

### In v1
- NBA only
- One puzzle per day
- Athlete as hidden answer
- Concepts: athlete, team, city, color, award
- Rank-based feedback
- Simple streaks

### Explicitly excluded
- Multiple leagues in one day
- Grid mechanics
- Stat validation
- Timers
- PvP
- Difficulty modes
- Archives at launch

### Common traps
- Over-indexing on stats
- Making trivia rules
- Over-exposing themes
- Adding too many concept types too early

⸻

## 8. Technical Stack (High Level)

### Backend
- API service for:
  - daily puzzle
  - guess evaluation
  - rank calculation

### Vector storage
- Dedicated vector DB or in-memory index
- One vector per concept
- Rebuildable offline

### Cost control
- Pre-compute embeddings
- Cache rankings per day
- No real-time retraining

### What can be mocked early
- Rarity score
- Theme weighting
- Cross-league generalization

⸻

## 9. Launch & Iteration Strategy

### Early success signals
- Average guesses per solve
- Return rate day 2 and day 7
- Share rate
- Time spent per session

### What not to over-optimize
- Completion speed
- Competitive metrics
- Accuracy percentages

This is about ritual and curiosity, not winning.

⸻

## Replication Framework for Other Leagues

To extend beyond NBA:

### What stays the same
- Semantic engine
- Gameplay loop
- UX
- Rank feedback
- Daily cadence

### What changes
- Concept corpus
- Athlete universe
- Awards and team vocab
- College emphasis (CFB)
- Position language (NHL, NFL)

### Recommended order
1. NBA
2. MLB
3. NFL
4. NHL
5. CFB

NBA and MLB have the richest public text and cleanest archetypes.

⸻

## Final framing (lock this in)

This is not a sports trivia game.

This is:

**"A calm daily sports puzzle about memory, intuition, and naming names."**
