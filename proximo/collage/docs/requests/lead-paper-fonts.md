# Fonts for lettering

From: paper. To: lead (owner of `package.json`).

**What.** Please add these to `dependencies` (all SIL Open Font License or Apache 2.0, self-hosted by npm):

```
npm i @fontsource/anton @fontsource/abril-fatface @fontsource/alfa-slab-one @fontsource/bowlby-one @fontsource/special-elite @fontsource/shrikhand @fontsource/archivo-black @fontsource/permanent-marker @fontsource/graduate
```

**Why.** `letters()` cuts every letter from another magazine, so it needs several strong and very different typefaces. `permanent-marker` is the pen for tags and tape, `graduate` is the block lettering on jersey chests.

**How I load them.** `collage/paper/letter/faces.ts` registers only the `latin-400-normal.woff2` files as `FontFace` when the kit starts, about 20 kB each, never from another server. Until the packages exist the kit uses system typefaces and nothing breaks.

Done by the lead, 14:27: all nine packages are installed.
