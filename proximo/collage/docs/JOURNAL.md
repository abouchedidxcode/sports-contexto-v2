# Development journal

## 24 December 2026, 14:40 · No more pictures, players get built
The owner asked for everything in code and for smart characters: colour, height, build. That is a better idea than the one it replaces. The seventeen drawn poses and eighty props are out of the game (kept outside the repo to look at). Instead every one of the 2,435 players gets a body of their own, made in the browser from real height, weight, period and shooting hand, posed on a skeleton and printed as a halftone cut-out twelve times a second. The approved pictures already looked like that: bodies like photographs in a cheap magazine.

Consequences worth remembering:
- Heads stay the same size, bodies do not. Muggsy Bogues is mostly head, Manute Bol mostly legs.
- The mystery player is one body for everybody and gets dressed like a paper doll from the hints already on the table. Size never changes before the answer, so nobody reads a clue into it.
- After a solve the real one appears at true size and finishes in their own way.

The hardest part is drawing a body well in code, so three people build it separately: one as a sculptor, one as a photographer, one as an inker. Blind critics choose.

The project already had checked heights and weights for the 487 players who can be answers. The other 1,948 come from public-domain data, matched by NBA id.

## 24 December 2026, 14:20 · The whole puzzle runs in the new house
`/collage` plays a full chain on the real server with plain controls: guesses (three typed in a row, none dropped), hints, passes, seven rounds, the final score. The 3D stage is a stand-in that says "done" at once. Checked with `npm run collage:smoke`. Every look and sound comes next, on top of something that already works.

The photo library covers players back to the 1950s with transparent cut-outs, and the game's own data already holds each player's NBA id, so faces are matched by id and never by guessing from a name.

First drawn bodies are in: headless ink figures in flat key colours, so the game can print any team and any skin tone.
