# Words

Every word on screen already exists in the current game. Reuse the code that makes it where you can, so the two can never drift apart. Where a word lives:

| Words | Source |
|---|---|
| Title screen, buttons, legal line, streak | `components/arcade/TitleScreen.tsx` |
| How to play, three slides and demos | `lib/client/howto.ts`, `components/arcade/HowToScreen.tsx`, `howto/HowToDemos.tsx` |
| Menu, stats | `components/arcade/MenuButton.tsx`, `Dialogs.tsx` |
| Player N of 7, round titles, score, closest | `engine/gauntlet.ts`, `components/arcade/GauntletApp.tsx`, `Hud.tsx`, `CalmBand.tsx` |
| Clue about the mystery player | `components/arcade/CarryCard.tsx`, `ClueLine.tsx`, `ConnectionRow.tsx`, `linkText.ts`, `lib/client/keyTerms.ts` |
| Shot clock, points, next hint | `components/arcade/ShotClock.tsx`, `lib/client/stakes.ts` |
| Hints and their tabs | `components/arcade/ClueDeck.tsx`, `HintPanel.tsx`, `VisualHint.tsx`, `lib/client/visualHints.ts`, `lib/shared/config.ts` |
| Search box, suggestions, nothing found | `components/SearchBox.tsx`, `components/arcade/RoundScreen.tsx` |
| Rank, zone, reasons, clue matches | `components/arcade/LatestGuess.tsx`, `LatestRow.tsx`, `GuessFeed.tsx`, `RowTag.tsx`, `lib/shared/types.ts`, `lib/shared/closeness.ts` |
| Pass | `components/arcade/RoundScreen.tsx`, `PassDialog.tsx` |
| Found, points, connections, next clue | `components/arcade/RoundClear.tsx`, `FoundCard.tsx`, `ForesightStrip.tsx`, `PointsLadder.tsx`, `LinkArt.tsx` |
| Final score, bands, chain, share, tonight's games | `components/arcade/FinalResults.tsx`, `FinalCard.tsx`, `BandLadder.tsx`, `ChainReview.tsx`, `ShareBox.tsx`, `ShareActions.tsx`, `TvGamesCard.tsx`, `lib/client/share.ts` |
| Look back at a player | `components/arcade/ReviewSheet.tsx` |
| Errors and offline | `components/arcade/GauntletApp.tsx`, `lib/client/useGauntlet.ts` |

When the current game says the same thing two ways (regular and compact layout), use the shorter one on phones.
Pictures may replace words only when a screen reader still gets the words.
