# The figure contest

Three people build the figure maker separately (`collage/figure-a/`, `-b/`, `-c/`), each behind `createFigureFactory` from `contract/figure.ts`. Nobody looks at the others' folders until the choice is made. Blind critics pick one from the same sheets. The winner moves to `collage/figure/`, and the best ideas of the other two are folded in. Everybody's work counts.

## The sheets
Same content, same size, plain black-paper background (`#1b1917`), no titles, no names, no letters that give the maker away. Save as `<project>/captures/figure-contest/<letter>/<name>.png`.

| File | Size | Shows |
|---|---|---|
| `lineup-news.png` | 2800x1300 | Muggsy Bogues, Allen Iverson, Michael Jordan, Kevin Durant, Shaquille O'Neal, Yao Ming, Manute Bol, left to right, feet on one line, true court sizes, standing, newsprint, **without heads** |
| `lineup-colour.png` | 2800x1300 | the same seven in full colour with their photo heads |
| `poses.png` | 2800x1800 | eight players of your choice, one each: dribble, jumper at release, layup, one-hand dunk, two-hand slam, block, defensive stance, shrug |
| `periods.png` | 2800x1000 | one typical body in the five uniform cuts, belted to slim |
| `strip.png` | 3200x700 | sixteen held poses in a row of one dunk, from run-up to landing |
| `phone.png` | 390x844 at pixel ratio 3 | eight figures at playing size (90 to 170 points tall) in newsprint with heads |
| `close.png` | 1600x1600 | one figure so large that hands, shoes, folds and line can be judged |

Until the paper kit prints `flats` and `plate`, add a simple cream border and dots yourself. Same sizes: Muggsy 63 in 136 lb, Iverson 72 in 165 lb, Jordan 78 in 216 lb, Durant 83 in 240 lb, O'Neal 85 in 325 lb, Yao 90 in 310 lb, Bol 91 in 200 lb (check them in `data/pack/pack.json`).

Also `cost.json`: milliseconds to print one pose (median and worst of 200) at hero, court and small size on this Mac, triangles, draw calls, texture memory, bytes of code and data shipped.

## What wins
1. Would somebody think a good illustrator drew it, or that it was cut from a printed photo? Anatomy, hands, weight, cloth, line.
2. The covered-head test: can you tell who is who from the bodies?
3. Does it sit under a photo head as if it were one person?
4. Does it hold up in every pose, from the smallest to the tallest, and in motion?
5. Is it still clear at phone size?
6. Cost.
