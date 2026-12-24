# The character maker

Owner, 2026-12-24: "Make everything and everything in code. No need to use any more image generation please." and "We're going to have to be smart also about when the player character's creation, the color, the height, the build, things like that. I think we could be pretty interestingly advanced with and yeah let's just do some sick shit."

So no player is a picture. Every player is **built**: from real facts, by code, in the browser, differently for each of the 2,435 people on the search list. Then the body is posed, printed in ink and halftone like a photo in an old magazine, cut out with scissors, and a real photo head is pinned on.

## The line
| Step | What | Who | Where |
|---|---|---|---|
| 1. Facts | height, weight, hand, period, way of playing | Looks | `collage/looks/`, `public/collage/looks.json` |
| 2. Colour | skin from the photo, jersey from the franchise | Faces, Cast | `faces.json`, `components/arcade/jerseyTrim.ts` |
| 3. Bones | real numbers to limb lengths and mass | Moves | `bonesFor` in `collage/moves/` |
| 4. Pose | twelve held poses a second, feet planted, hands reaching | Moves | `collage/moves/` |
| 5. Flesh, uniform, print | muscle, cloth, shoes, ink line, shade, cut outline | Figure | `collage/figure/` |
| 6. Paper | dots, misprint, border, thickness, bending, shadow | Paper | `collage/paper/` |
| 7. Acting | who stands where, does what, when | Cast, Motion | `collage/cast/`, `collage/director/` |

The types are in `collage/contract/figure.ts`.

## What must be true
1. **The covered-head test.** Line up Muggsy Bogues (5'3", 136 lb), Allen Iverson (6'0", 165), Michael Jordan (6'6", 216), Kevin Durant (6'11"), Shaquille O'Neal (7'1", 325), Yao Ming (7'6", 310) and Manute Bol (7'7", 200) without heads. A fan names most of them from the body. Anybody can order them by height and by weight.
2. **Heads stay the same size, bodies do not.** Real heads hardly differ. Muggsy is mostly head, Manute is mostly legs. Heights on the court come from `statureFor`, a little larger than life.
3. **Weight is shape, not scale.** More weight means thicker neck, chest, waist, arms and thighs and a slower, wider stance. Less means visible elbows, knees and collarbones. Never a joke about anybody's body.
4. **Drawn by a good hand.** Deltoid, biceps, forearm, kneecap and calf are where they belong in every pose. Hands have fingers that do something. Cloth hangs, bunches and flies. Shoes have soles, laces and weight. Line gets thicker in shadow and at overlaps and thinner in light. Shade is made for halftone: clear shapes of light and dark, no mush.
5. **Clothes tell the period.** Satin shorts with a belt in 1958, very short shorts and long striped socks in 1977, loose in 1995, over the knee in 2004, slim with tights in 2020. Shoes follow. All shapes are our own, no brand marks.
6. **Hands are right.** Left-handers shoot, dribble and dunk with the left.
7. **They move like a print that is replaced twelve times a second.** Because bodies are code, every held pose is a new drawing: real run-ups, real follow-throughs, a real dunk, no sliding pictures.
8. **It fits the face.** Neck, arms and legs match the skin in the photo, in colour and in newsprint. The light on the body comes from the upper left.
9. **Honest numbers.** The project's own checked numbers first, then public-domain data, then the average for that position and period, marked as such. Skin is only ever measured from the photo. Without a photo it stays bare paper. Nothing about a body is guessed from a name or a country.
10. **Cheap.** Printing one pose costs under 3 ms on this Mac and is planned for under 8 ms on a mid-range phone. Standing figures print only when their pose changes.

## The mystery player is a paper doll
Before the answer is known there is one body for everybody: `moves.stranger`, black paper, same size, same shape, every round. What may change is only what the player has already been told, drawn from the hint on the table and nothing else:
- the hint gives position and years: shorts, socks and shoes of that period are cut out and folded onto the black figure with paper tabs;
- the hint gives the teams: the jersey is patched together from torn strips in those teams' colours, in career order;
- the hint gives the initials: they are taped to the chest;
- size and build never change before the answer, so nobody reads a clue into them.

Then the last guess hits, the black paper rips away, and the real one is underneath: Muggsy drops to his height, Manute unfolds to his. That is the moment to build everything for.

## Finishes
A solved player finishes in a way that suits them (`Look.style`): a tower slams with two hands or hooks it in, a flyer takes off early and hangs, a slasher finger-rolls or reverses, a handler crosses over first, a shooter steps back and drops it from far. Small players may get there with a comic-book leap, never as a joke on them. No pose that belongs to somebody's logo.
