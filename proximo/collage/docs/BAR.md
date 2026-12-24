# The bar

One file for what "good" means. Every number lives here and nowhere else.

## What we are making
Proximo Hoops, the daily "guess the NBA player" chain, as a 3D basketball magazine that plays itself. Same rules, same words, same puzzle, same server. New everything else. It sits beside the current site at `/collage` and never replaces or edits it.

## The owner, word for word
- "i like the Magazine collage the most, and something cool about this one is we could put players faces on the characters"
- "Make this a triple A experience, use as many subagents as you would like [...] be ambitoius, follow good gauntlet loop best practices"
- "Make everything and everything in code. No need to use any more image generation please. Use a lot of subagents. Do your best work and make something really awesome here please."
- "We're going to have to be smart also about when the player character's creation, the color, the height, the build, things like that. I think we could be pretty interestingly advanced with and yeah let's just do some sick shit."
- "Something 3D would be awesome. Something kind of like arcadey would be great."
- "a much, much better engaging visual representation of this game"
- "i like the idea, but lets mix up the colors"
- "We need to just start with an example set. [...] Let's not go all out on making all available players. Let's just have a very very polished world with just a subset of players to begin with." (EXAMPLE_SET.md: 36 players, one chain of seven perfect first)
- Earlier, about this same game: "make an elite out of the world interactive experience that follows these same rules but is instead a visual masterpiece of a game. use three JS, very mobile friendly"
- Earlier, about this same game: "you're making these way too fast and without proper thinking and effort, do not change the wording, do not change the rules, i just want something mindblowing, and graphical, and themed to the game"
- Earlier, about invented words on screen: "what do you mean whos in the shadow?"

These outrank every critic. A critic may say a choice is carried out badly. A critic may not reverse it.

## Never break
1. Rules, scoring, timing, ranks and wording stay exactly as in the current game. Every word on screen comes from the current code (see COPY.md). No new slogans, labels or jokes.
2. The mystery player's identity never reaches the browser before the solve or the pass. Never ask for the answer's photo early. Never vary the silhouette, pose, size or colour by anything only the server knows.
3. Never show "wrong", "invalid", "failed", "incorrect" or "game over".
4. The current site keeps working, unchanged.
5. Nothing is pushed, published or deployed. No generated pictures, no paid generation, no downloaded art or recordings: everything is made in code (ART.md). No personal or project details in requests to outside sites.
6. Player photos stay out of git and the game looks finished without them.

## Feel, measured
| Moment | Target |
|---|---|
| Key press or tap to a visible answer from the interface | under 50 ms |
| Pick a name to the cut-out moving on screen | under 100 ms, before the server replies |
| Server reply to the cut-out slapping down with its rank | 450 to 900 ms |
| Typing the next name while the last one is still landing | always possible, nothing is lost |
| Cover to typing | under 2.5 s, any tap hurries it |
| Solve: last guess landing to the name readable | 1.2 to 2.0 s |
| Solve: whole celebration to the player card | 3.5 to 5 s, any tap hurries it after 0.6 s |
| Page turn to typing | under 2.2 s, any tap hurries it |
| Shot clock, rebounds, points | identical to the current game |

## Runs everywhere
- Phone first: 390x844 portrait is the design size. Also 360x640, 430x932, 768x1024, 1024x768 and 1440x900. Notches and home bars respected.
- With a phone keyboard open the hoop, the mystery player, the newest guess, the clue, the suggestions and the input all stay visible.
- 60 frames a second on a mid-range phone from the last four years and on an ordinary laptop. Pixel ratio capped at 2 on phones. Fewer than 120 draw calls and 150k triangles in a normal round with 12 guesses. Worst frame during a slap or page turn under 34 ms on this Mac, no visible hitch.
- First visit: cover on screen within 2.5 s and 2.5 MB on a normal phone connection; a full game under 9 MB, faces loaded only when needed.
- Memory is the quiet killer: an earlier three.js game of the owner passed every emulated phone and crashed on a real iPhone at about 1,035 MB, and ran at 618. A whole seven-round game stays under 450 MB for the page's process and under 160 MB of textures and buffers on the graphics card, measured in WebKit, and does not grow from round to round. No multisampling on phones with a pixel ratio of 2 or more.
- GPU context loss, a missing texture, a slow or refused request, a tab in the background and a rotated phone are all survived.

## Everyone can play
- Every action works with a keyboard and with a screen reader. The stage is decoration to assistive technology; the words are real text.
- Colour is never the only signal. Text contrast at least 4.5 to 1, large type 3 to 1. Touch targets at least 44 px.
- Reduced motion replaces flights, shakes and camera moves with cuts and fades and loses no information. No more than three flashes in any second, ever.
- Sound is on from the first tap, with the same on/off switch in plain sight, and the choice is remembered. Everything heard is also seen.

## What we compare against
The four approved pictures are the floor. These finished works are the bar for craft, not for copying: Tearaway (paper that feels handmade), Paper Mario: The Origami King (paper crowds and stages), Spider-Verse films (print texture, stepped motion, impact), NBA Jam and NBA Street (arcade energy, big heads, hang time), Persona 5 (interface that performs).

Score by eye, 0 to 10, against the pictures and that craft bar. A picture of the build scores at most 5 while any element of the approved pictures is missing. "Good for a web page" is a 4.
