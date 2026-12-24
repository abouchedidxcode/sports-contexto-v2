# The example set

The owner, 14:47 on 24 December, while everybody was building for all players:

> "You can't possibly be making every player's body and uniform match their face. We need to just start with an example set. That way we know what this looks like and stuff and then we'll kind of continue building. Let's not go all out on making all available players. Let's just have a very very polished world with just a subset of players to begin with."

So the first version has **36 players and nobody else**, and all the time saved goes into polish.

## What it means
- `NEXT_PUBLIC_COLLAGE_SET=1` (on in the dev server and the preview): the search list offers the 36, today's chain and the random chains are three real chains made of 21 of them. Without the switch the full game plays as before.
- **Every person on the court is one somebody looked at**: photo, neck, skin, uniform, body, pose and finish agree with each other. Nobody else can appear, so nobody works on anybody else.
- Rules, ranks, clues and words stay what they are. Ranks still count all 2,435 players.
- The code stays general where that costs nothing. When the owner likes the 36, the next names are added as rows.

## Where things are
| What | File |
|---|---|
| Who is in it, which season, which shirt, what they wear, how they stand, score and celebrate | `collage/set/costumes.ts` (`costumeOf(id)`) |
| The switch and the name list | `collage/set/index.ts` (`exampleSet()`, `pickable(items)`) |
| The three chains. **Answers: server only, never import this from anything the browser loads** | `lib/server/exampleChains.ts` |
| Tests | `tests/collage/example-set.test.ts` |

The photo came first: the season is one in which the player looked like the photo, and the shirt is from that season. Change a row when your eyes say so, and say why in the commit. Facts (team, season) are checked against the project's data by the test.

## Order of work
**One chain first, perfect, then the rest.** The first seven to finish, whatever you make: Kareem Abdul-Jabbar, Bob McAdoo, Michael Jordan, Vince Carter, Tracy McGrady, Dikembe Mutombo, Yao Ming.
Together they are the whole range: 198 to 229 cm, 90 to 141 kg, 1974 to 2015, short shorts to baggy, one black-and-white photo. (That these seven belong together is for us. Never show the list in the game, in a lab page that ships, or in a file the browser loads.)
Then the other 14 who can be the mystery player (`EXAMPLE_CHAINS`), then the 15 who can only be guessed.

## A person is finished when
1. A fan names them from a still of the playing view on a phone, without the tag.
2. The head sits on the neck: same skin, same width, same light, no gap, no collar from the photo.
3. The uniform is the right one for the face: period, cut, colours, three letters.
4. Height and build are theirs next to the others: Yao looks down on everybody, O'Neal is the widest, Iverson and Paul are small and quick.
5. Standing still they look like a person with an attitude, not a passport photo.
6. The finish is theirs: Abdul-Jabbar's sky hook, Mutombo's block, Carter's windmill, Curry from the parking lot. Never the famous leap that is a shoe company's trademark: Jordan dunks another way.
7. It holds up large (the reveal) and small (the court).
