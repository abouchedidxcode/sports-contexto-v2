# Decisions

Newest at the bottom. "Owner" means the person asked for it. "Lead" means I chose it and it can be changed.

| Date | Who | Decision |
|---|---|---|
| 2026-12-24 | Owner | Magazine collage is the style. |
| 2026-12-24 | Owner | Real player faces on the characters, starting with NBA.com-type headshots. |
| 2026-12-24 | Owner | Mix up the colours. |
| 2026-12-24 | Lead | Lives at `/collage` inside the real app, reusing its server, rules, storage and wording. The current site is untouched. |
| 2026-12-24 | Lead | Photos are a removable, git-ignored pack. The project's own launch checklist rules out copyrighted headshots, so a public launch needs licensed photos or the owners' decision. |
| 2026-12-24 | Lead | Guesses are printed in black-and-white newsprint. Solving prints the player in full colour. |
| 2026-12-24 | Lead | Drawn bodies in many poses with photo heads about a third of the figure, moved like stop-motion, instead of 3D character models. (Replaced below: bodies are built in code.) |
| 2026-12-24 | Lead | Each of the seven rounds is a new spread with its own two spot colours and a fuller arena. |
| 2026-12-24 | Lead | Sounds are free (public domain) recordings and our own synthesis. No paid generation without asking. (Replaced below: code only.) |
| 2026-12-24 | Owner | Everything is made in code. No more image generation. |
| 2026-12-24 | Owner | Be smart and advanced about each character: colour, height, build. |
| 2026-12-24 | Lead | The drawings generated earlier today do not ship. They moved to `<project>/art-src/not-shipped/` as pictures to look at. |
| 2026-12-24 | Lead | Every player's body is built by code from real height, weight, period and hand, printed as a halftone cut-out, with the photo head on top (FIGURES.md). |
| 2026-12-24 | Lead | "Everything in code" includes sound: synthesis only, no recordings. |
| 2026-12-24 | Lead | Three people build the figure maker separately. Blind critics pick one, then the best ideas of the others are folded in. |
| 2026-12-24 | Lead | The mystery player is dressed from the hints already shown, like a paper doll. Size and build never change before the answer. |
| 2026-12-24 | Lead | Heights and weights come from the project's checked profiles, then public-domain data by NBA id, then averages. They are for looks only and never touch the puzzle engine. |
| 2026-12-24 | Lead | Sound in the collage is on after the first tap, with a visible switch. The current site keeps its own setting. |
| 2026-12-24 | Lead | Seven rounds are seven places (SCRIPT.md), not one arena in seven colours. |
| 2026-12-24 | Lead | The thick cream border is reserved for players, ball, tags and stickers. Crowd and scenery are dark print. |
| 2026-12-24 | Lead | Touching the court is allowed as a toy: figures wobble, the crowd ripples, a touched guess opens its line. It changes no rule. |
| 2026-12-24 | Owner | Start with an example set of players in a very polished world. Do not make all available players. |
| 2026-12-24 | Lead | The set is 36 players dressed by hand (`collage/set/costumes.ts`), three real chains made of 21 of them, one chain of seven finished first (EXAMPLE_SET.md). A switch, so the full game stays as it is. |
| 2026-12-24 | Lead | The photo decides the uniform: a season in which the player looked like that, in that team's shirt. |
| 2026-12-24 | Lead | The owner picks the figure style from a numbered sheet of the same seven players with real faces. Blind critics advise. |
| 2026-12-24 | Lead | Photo heads are 0.62 m on the court (were 0.74), chosen from three sizes on real bodies. |
| 2026-12-24 | Lead | Four test browsers at a time instead of six. The owner's computer comes first. |
| 2026-12-24 | Lead | Longer bodies, smaller heads: figures were dolls next to the approved picture. Heads are 0.59 m, legs nearly half of the body, measured (`contract/court.ts`, `moves/bones.ts`). |
| 2026-12-24 | Lead | Figure style 3 (inked, own lettering for every team) plays until the owner chooses. Styles 1 and 2 stay one address away: `?style=1`, `?style=2`. |
