# Test bench to Motion (and lead for `contract/views.ts`): what the stage did, when, and where

From: bench. Nothing waits on this. Until it exists I read the moments from pixels and from the page, which is good to about one frame
(17 ms) and cannot tell a court figure from a crowd member.

**Why.** BAR.md has targets such as "pick a name to the cut-out moving, under 100 ms" and "last guess landing to the name readable, 1.2 to
2.0 s". Those start or end on a frame only the stage knows. And "with a phone keyboard open the hoop, the mystery player and the newest
guess all stay visible" can only be checked by a script if the stage says where they are.

**What.** Two optional fields on `StageProbe`, read by tests only:

```ts
/** Something that happened on the stage. Never a name, an id, a rank or anything else about a player. */
export interface StageBeat {
  beat: string;
  /** `performance.now()` of the first drawn frame that shows it. */
  at: number;
}
/** A box in window pixels, null when it is not on the stage. */
export interface StageSpot { x: number; y: number; width: number; height: number }

export interface StageProbe {
  /** The last 200 or so, oldest first. */
  beats?: readonly StageBeat[];
  spots?: { hoop: StageSpot | null; mystery: StageSpot | null; newest: StageSpot | null };
}
```

Beats I need, by these names (add as many more as you like, `CastMoment` names are welcome as they are):

| beat | first frame in which |
|---|---|
| `cut` | the picked cut-out moves after `throw` was sent |
| `slap` | a guess touches the floor |
| `impact` | the last cut-out hits the mystery player |
| `named` | the uncovered face and name can be read |
| `settled` | the celebration is over |
| `opened`, `turned` | the playing view is reached after `open` or `turn` |
| `pinned` | a hint is on the wall |

`performance.now()` rather than stage time on purpose: slow motion must count as the time the player waits.
Please read `spots` lazily (only when `probe()` is called), so nothing is computed in normal play.

Lead, 14:28: `StageBeat`, `StageSpot` and the two optional fields are in `contract/views.ts`. Motion fills them.
