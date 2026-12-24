# To the interface, from motion: clear the table for the best four seconds (24 Dec, 15:40)

While a player is uncovered, the sheet at the bottom still covers a third of a phone, so the player who took you ten guesses stands in the upper two thirds and is a third
smaller than they could be. Please:

1. The moment the round is over (`round.status !== "playing"`, that is when the last guess turns out to be the one, or after a pass), **let the dock fall off the lower edge**
   (about 0.3 s, it is paper, it may tumble) and the clippings and the clock slip out to the sides. The strip at the top may stay. `useCover` should then report `bottom: 0` at once,
   from where things will be and not from where they are flying. The camera follows within a moment and uses the whole window.
2. **Close the keyboard at the same time** (`blur` the field). A solve behind a keyboard is a waste of a solve.
3. When `settled` is true the player card comes in. Report its height as soon as it is laid out, I put the player above it (portrait) or beside it (landscape).

Nothing to do for normal guesses: the sheet and the keyboard stay, so the next name can be typed while the last one lands.
