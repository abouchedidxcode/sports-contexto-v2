# Development journal

## 24 December 2026, 15:13 · Athletes, not dolls
Seven real players stood in the paper gym for the first time, with their own faces, sizes and uniforms. The faces worked at once, the bodies did not: next to the approved picture they were dolls. Measuring helped more than arguing. In the picture a head is 15 % of the figure and the waistband sits at 59 %, ours were at 22 % and 51 %. Now players are 6 % taller, heads 5 % smaller and legs a larger share of the body. The second half of the cure is stance: nobody in the approved picture faces the lens with both arms the same.

Two makers built the hoop as 3D geometry covered with paper and both got to about half of what the picture has. The picture is a drawing, so the third maker draws it, cuts it out and stands it up in layers. When two people miss the same goal, change the method and not the person.

All seven places are in, and the crowd is now what the picture promised: dark printed photographs with spots of the round's two colours.

## 24 December 2026, 15:00 · Thirty-six people instead of two thousand
The owner stopped us at the right moment: "We need to just start with an example set." Until then the plan was a body for all 2,435 players, right on average and looked at by nobody. Now there are 36, each one matched by eye: the photo decides the season, the season decides the cut and the shirt. McAdoo's black-and-white photo from the seventies gets a Buffalo shirt, late Vince Carter gets Memphis, Payton and Kemp get their Seattle green.

A search through the real puzzle engine found three valid chains made only of icons. The first runs from Abdul-Jabbar to Yao Ming. So the first version is a real game with real clues in which everybody who can walk onto the court has been looked at.

One trap avoided: the browser gets the list of 36, never the chains. Those are answers and stay on the server. A test guards it.

Also learned: photo heads at a third of the figure make bobbleheads. A quarter keeps the face readable and the body an athlete's.

## 24 December 2026, 14:43 · Seven real builds without heads
Twenty minutes after the switch to code, a stranger could name most of seven headless bodies: Bogues, Iverson, Jordan, Durant, O'Neal, Yao, Bol. Shorts alone tell the decade. The first torn-paper court stands too, printed pale until a guess lights a band up.

What went wrong and what we learned:
- The first hoop was finished in fourteen minutes and looked like it: a ring standing upright, a solid block for a target. Its machinery was fine, its maker had never seen it, because the paper shader was broken at that moment. "Written, not seen" is worth nothing. A second maker starts from the approved picture and has to compare after every step.
- The first crowd was rows of round doll heads with cream borders. New rule: a cream border means "this is a player". The crowd is one dark printed photograph per row.
- Seven colour pairs are not seven rounds. The world builder turned them into seven places: practice gym, street court, pep rally, big-city arena, tent in a park, rooftop at night, the final.
- The project's own data gives eight fathers and sons one shared body (Larry Nance and his son, for example). For looks they are told apart now. The data itself is untouched and goes to the owner as a note.

## 24 December 2026, 14:28 · No more pictures, players get built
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
