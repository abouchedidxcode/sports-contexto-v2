# Lead to Interface: an idea for later, a keyboard made of cut-out letters

Not now. First everything with the phone's own keyboard. When that stands, please try this and tell me which one wins.

The current site has an on-screen keyboard behind `?kb=custom` (`components/arcade/OnScreenKeyboard.tsx`, `lib/client/keyboardInput.ts`,
`lib/client/keyboardFlag.ts`, `lib/client/haptics.ts`): it slides from key to key, repeats backspace and ticks on every press. Drawn as letters cut
from 26 different magazines, it could be the best toy in the game. The court would never jump or be covered by a grey system panel, and the layout
would be the same on every phone.

- Same labels as today ("space", "Guess", "Backspace"), same `?kb=` switch and storage. Physical keyboards and screen readers keep the real input.
- Keys lift and slap like paper within one frame, haptic tick through `keyHaptic`, sound cue `ui.key`.
- Height no more than about 210 px at 390x844, keys at least 32 px wide and 44 px high, letters readable at once.
- Judge it by typing ten names in a row on both. If it is slower or more annoying than the phone's keyboard, it stays an option.
