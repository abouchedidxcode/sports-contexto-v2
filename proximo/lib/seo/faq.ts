export interface FaqItem { question: string; answer: string }

/** Shared by the visible FAQ and the FAQPage JSON-LD so the two always match. */
export const FAQ: readonly FaqItem[] = [
  { question: "Is Proximo Hoops free?", answer: "Yes. It is free to play, with no account and no sign-in." },
  { question: "How often is there a new chain?", answer: "A new daily chain unlocks at midnight Eastern. Everyone gets the same seven players that day." },
  { question: "Can I play more than once a day?", answer: "Yes. After you finish the daily chain you can play as many random chains as you like." },
  { question: "What does the rank number mean?", answer: "Each guess gets a rank. Rank #1 is the mystery player, and the lower the number, the closer your guess is." },
  { question: "Do I lose anything for guessing a lot?", answer: "No. Guesses are unlimited. Points depend on how many hints are showing when you find the player, and a hint drops each time the shot clock runs out. You can also pass a player for 0 points." },
  { question: "Do the players get harder?", answer: "Yes. The chain runs from popular names to deeper cuts, so each player is a little harder to recall than the last." },
  { question: "Is my progress saved?", answer: "Your streak and stats are saved on your own device, so clearing your browser data removes them." },
];
