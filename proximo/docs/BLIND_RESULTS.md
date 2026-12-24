# Blind-suite history (honest record)
| Date | Engine | Fan suite (authored with the weights) | Blind suite (independent author, algorithm unseen) |
|---|---|---|---|
| v3.0 first blind run | family 30/26/20, country 14->9, tags 3 | 114/115 (99%), holdout 29/29 | **131/150 (87%)**, holdout 34/38 (89%) |
| after fixing the generalizable failure clusters | family 52/46/30, country 14, role tags 4 (cap 8), DPOY role-twin 8 unfaded | 114/114 (100%) | 137/150 (91%), holdout 36/38 (95%). **No longer blind**: the remaining 13 misses were read and left alone (mostly HARD cases or one-season-teammate judgement calls); a fresh independent set is recommended before the next retune. |

Cluster fixes made after the first blind run, each a principle rather than a one-off: relatives rank near the top regardless of era; same-country non-US players bond more strongly; defensive anchors are twins across decades. Left unfixed on purpose: one-season teammates of modest stature (Lowry for Kawhi, Kwame Brown for Jordan), and young-duo salience (Jalen Williams for SGA), which need season-level honors data the pack lacks.
| v3.1 (teammate 17/sqrt-season, era max 14, salience floor 0.45 at stature 30, after the product review's Tatum/Westbrook finding) | as above plus rebalance | 114/114 (100%) | 141/150 (94%), holdout 37/38 (97%). Also not blind. |

**Interpretation.** Only the first row is an independent measurement. The later rows show the engine still agrees with the authored expectations after changes; they are regression guards, not evidence of accuracy. A fresh independently written set is the first item in ROADMAP.
