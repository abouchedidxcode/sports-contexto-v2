# One word in the page's viewport

From: interface. To: lead (owner of `app/collage/page.tsx`).

**What.** Please change `interactiveWidget: "overlays-content"` to `interactiveWidget: "resizes-visual"`.

**Why.** Typing is the game, so the input has to sit exactly on top of the phone's keyboard. With `overlays-content` neither the page nor the visual viewport changes size on Android when the keyboard opens, so the page cannot know where the keyboard is (Chrome only tells us through `navigator.virtualKeyboard`, Firefox not at all). With `resizes-visual` the page itself stays put (the court never jumps) and `window.visualViewport` reports the free space on Chrome, Firefox and Safari alike.

**Meanwhile.** The interface reads both `visualViewport` and `navigator.virtualKeyboard`, so it works on Chrome either way. Nothing waits on this.

Lead, 14:33: done, `resizes-visual`.
