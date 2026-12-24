# How this was made

From an empty route to a playable game in about two hours on 24 December 2026: one lead agent, about twenty builders over the day, and one independent tester. This is how, so you can go on the same way with one agent or with many.

## The steps
1. **Play the original first.** Learn the rules by playing and by reading the code. Rules and words are fixed from then on.
2. **Show looks before building.** Several rounds of mock-ups, phone and desktop, truly different from each other. The owner picked "Magazine collage". Those pictures are the floor (`pictures/`).
3. **Write down what good means** before anybody builds: `collage/docs/BAR.md` (numbers and "never break"), `ART.md` (sentences a stranger can mark pass or fail), `SCRIPT.md` (what happens when), `COPY.md` (where every word comes from).
4. **Build the skeleton and the contract first, alone.** `collage/contract/` holds the types everybody builds against. The whole puzzle ran through plain stand-ins in twenty minutes. After that every builder had something running to look at.
5. **One area per builder, with its own folders.** Nobody edits another's files. Need something from somebody? A small file in `collage/docs/requests/` with what, why and the exact interface. The owner of the area answers at the bottom.
6. **Everybody loops:** build, look at real pictures and film at full size, put them beside the approved picture, name the three worst things, fix the worst, look again.
7. **Lab pages.** Each area can be seen alone at `/collage/lab/<area>`, in development only.
8. **The lead looks at the real game**, not at reports, and sends short numbered notes: what is good, what is worst, in which order.
9. **A playable copy is built from commits only,** tested, and swapped in when it passes. The owner plays that one, so half-finished work never reaches them.
10. **Fresh critics** get the running game and never the builder's explanation. They change nothing.
11. **Stop when gains get small,** and show it early.

## Rules that paid off
- "Written, not seen" is worth nothing. Say what you saw, and where.
- **When two makers miss the same goal, change the method, not the person.** The hoop failed twice as 3D geometry. The third maker drew it, cut it out and stood it up in layers, and it was right in half an hour.
- **Start with a small set.** The plan was a body for all 2,435 players. The owner cut it to 36, each checked by hand. That made it good.
- **Hold a contest for the hardest part.** Three makers built the bodies in three ways without seeing each other's work.
- **Measure instead of arguing.** The bodies looked like dolls until somebody measured the picture: a head is 15 % of the figure, not 22 %.
- Look at the real page, not only the lab. A cover that was perfect in its lab showed the wrong page in the game.
- Every check must be able to fail: plant the fault, see it caught, take it out.
- Answers stay on the server. Every new endpoint or file needs a test that proves it.

## What went wrong
- Several big things had no owner until late: the ending, the sound in the real game, memory. Give every item in PLAN.md one name.
- The test robot guesses every second, so films looked frantic. The real timing was too fast for people too. Let a person play early.
- Many builders in one folder saw each other's half-finished files. With few agents, use one branch or git worktree per area. If you share a folder: commit by path, never stash, reset, clean or `git add -A`.
- Too many hidden browsers slow the computer down. `collage/qa/slot.mjs` allows four at a time.

## Size of the team
What is left does not need twenty agents. One good agent can go through PLAN.md in order. With helpers, three or four at a time is plenty: motion, interface, sound and ending can run side by side, because they own different folders. Memory and the phone come after them.
