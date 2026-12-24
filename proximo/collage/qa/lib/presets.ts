export interface Preset { what: string; seed: string; script: string }

/** Takes everybody can ask for by name. The seed decides the seven players, so the same preset shows the same chain every time. */
export const PRESETS: Record<string, Preset> = {
  tour: {
    what: "every screen and every kind of moment once",
    seed: "bench-3",
    script: `
      cover first; wait 1.2s; still cover-slides
      slides; wait landed; wait 1s; still first-court
      home; wait 1.5s; still cover
      play random; wait 0.6s
      guess far; guess deep; typing Kob; wait 0.5s; still suggestions; clear
      guess three
      wait hint; wait 1s; still clock-hint
      guess midrange; guess paint; hint; wait 0.8s; guess rim; still rim
      solve; wait 1.6s; still found
      next; wait 0.4s
      miss Zzyzx; wait 0.6s
      fast deep, three, paint; wait landed
      keep; pass; wait 1s; still passed; next
      stats; wait 0.8s; still stats; close
      guess rim; solve; next
      solve; skip; next
      pass; next
      solve; next
      guess paint; solve; wait 0.8s; next
      wait still; wait 1.5s; still final
      home; wait 1.5s; still cover-after`,
  },
  "closing-in": {
    what: "one round from far away to the rim and the solve",
    seed: "bench-1",
    script: `cover; wait 0.8s; play random; wait 0.4s
      guess far; wait still; still one-guess; guess deep; guess three; wait still; still three-guesses; guess midrange; guess paint; wait still; still five-guesses
      guess #6; guess #3; guess #2; wait still; still rim
      wait 0.6s; solve; wait 2s; still found; next; wait landed; wait 1s; still next-court`,
  },
  round: {
    what: "one whole round as a critic gets it: the cover, the opening, guesses from far to near, a hint, names in a hurry, the solve, the card, the page turn",
    seed: "bench-1",
    script: `cover; wait 2.5s; still cover; play random; wait landed; wait 0.8s; still empty-court
      guess far; wait 0.6s; still first-guess; guess three; wait 0.5s
      hint; wait 1.2s; still hint
      guess midrange; wait 0.4s; guess paint; wait still; still four-guesses
      fast rim, deep; wait landed; wait still; still six-guesses
      typing Jo; wait 0.6s; still suggestions; clear; wait 0.6s
      solve; wait 2.5s; still found
      next; wait landed; wait 0.8s; still second-court
      guess paint; wait still; wait 0.6s; still second-court-one-guess`,
  },
  many: { what: "thirty guesses in one round", seed: "bench-4", script: `cover; play random; repeat 3 { fast 10; wait landed }; wait 1s; still thirty; guess rim; solve; wait 1s` },
  fast: { what: "names as quickly as a person can type them", seed: "bench-2", script: `cover; play random; fast 8; wait landed; wait 0.5s; still landed; solve; next; fast 5; wait landed; solve; wait 1s` },
  clock: { what: "the shot clock runs out for every hint", seed: "bench-6", script: `cover; play random; guess far; repeat 4 { wait hint; wait 1.2s }; still all-hints; guess rim; solve; wait 1.5s` },
  passer: { what: "a player who passes all seven", seed: "bench-5", script: `cover; play random; keep; guess deep; finish passing; wait still; wait 1.5s; still final` },
  returning: {
    what: "leaving and coming back: in mid-round, after a solve, after the end",
    seed: "bench-4",
    script: `cover; play random; guess three; guess paint; hint; wait 0.8s
      leave 3s; wait 0.5s; still back-from-another-tab
      home; wait 1.2s; still cover-mid-round; resume; wait landed; wait 0.5s; still resumed
      reload; cover; wait 1s; resume; wait landed; wait 0.5s; still reloaded
      solve; reload; cover; wait 1s; still cover-one-solved; resume; wait 1.5s; still found-again
      next; finish solving; wait still; wait 1s; reload; cover; wait 1.2s; still cover-finished`,
  },
  approved: {
    what: "the moment in the approved pictures (#510, #6 and #2 standing, one hint, clock at 14) in the three rounds with those colours",
    seed: "bench-3",
    script: `cover; play random; pass; next
      hint; guess #510; guess #6; guess #2; wait still; wait clock 14; still approved-round-2; pass; next
      hint; guess #510; guess #6; guess #2; wait still; wait clock 14; still approved-round-3; pass; next
      hint; guess #510; guess #6; guess #2; wait still; wait clock 14; still approved-round-4`,
  },
};
