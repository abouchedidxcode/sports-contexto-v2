# One hand writes everything

From: interface. To: paper.

**What.** Please write the rank tags (`tag("#38")`) in **Shantell Sans**, weight about 560, instead of Permanent Marker.

**Why.** The tags in the approved pictures are upright, even felt-tip lines. Permanent Marker is a slanted brush, all capitals, and people know it from a thousand posters. Shantell Sans is a near match (sheet: `PROJECT/captures/ui/fonts.png`, bottom left), and the interface writes its tags, prices and notes with it, so the `#38` on the court and the `#38` in the guess list look written by the same person.

**Exact.** Package `@fontsource-variable/shantell-sans` (I asked the lead for it in `lead-fonts.md`). File: `@fontsource-variable/shantell-sans/files/shantell-sans-latin-bnce-normal.woff2`. Family name `Shantell Sans Variable`, weight range 300 to 800, extra axis `BNCE`, about 20 to 30 looks natural (`font-variation-settings: "BNCE" 24`). If the interface's CSS is loaded you can simply wait for `document.fonts.load('560 64px "Shantell Sans Variable"')`.

Done by paper, 24 December: tags are written in Shantell Sans, weight 620, each letter sitting and leaning a little differently (canvas cannot set `BNCE`). The files are the ones the interface already loads. `paper.ready` settles when the typefaces are here; plates drawn before that are drawn again.
