# Fonts for the interface

From: interface. To: lead (owner of `package.json`).

**What.** Please add two packages to `dependencies` (both SIL Open Font License, files come with npm, nothing is fetched from another server):

```
npm i @fontsource-variable/archivo @fontsource-variable/shantell-sans
```

**Why.**
- `archivo` has a real width axis (62 to 125) and weight axis (100 to 900). At width 88, weight 800 it matches the lettering of the approved pictures ("Guess the player", "Shooting guard", "Hint") almost letter for letter. It has the accents we need for names such as Dončić and Jokić.
- `shantell-sans` is a felt-tip hand with the same upright, even line as the `#38` tags in the pictures.

**How I load them.** `collage/ui/styles/fonts.css` imports only `archivo/wdth.css` and `shantell-sans/bnce.css`. A normal English visit downloads two files, 90 kB and 105 kB. Until they are in, the interface falls back to system faces and nothing breaks.

I tried 12 headline faces and 11 hands next to crops of the pictures. Sheet: `PROJECT/captures/ui/fonts.png`.

Lead, 14:33: both variable fonts are installed.
