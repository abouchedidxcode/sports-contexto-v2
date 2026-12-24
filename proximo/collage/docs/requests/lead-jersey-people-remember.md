# Cast to Lead and Looks: the jersey people remember

From: cast. Nothing waits on it, today I use the team of the search list.

Faces are now easy to name in the playing view (`captures/cast/faces-playing-size.png`). What fights them is the jersey: the search list only knows a player's
**last** team, so Jordan stands there in Washington, O'Neal in Boston and Rodman in Dallas. A fan trips over that before anything else.

Could `looks.json` carry one more fact per player, worked out from the project's own ledger:

```ts
/** Three-letter code of the franchise somebody is known in: the current one for active players, the one with the most seasons for everybody else. */
team?: string;
```

I would use it for the jersey on the court only. Text, suggestions and everything the game says stay as they are. It is the same for a guess and for an answer, and
it never says anything about today's player.
