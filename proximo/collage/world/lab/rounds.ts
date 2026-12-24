import type { AnswerView, RoundView } from "../../contract";

const TEAMS = ["CHI", "LAL", "BOS", "NYK", "SAS", "MIA", "PHX"] as const;

/** Made-up players for looking at the world alone. */
export const answersFor = (count: number): AnswerView[] => TEAMS.slice(0, count).map((team, i) => ({
  id: `lab-${i}`, name: `Player ${i + 1}`, team, group: (["G", "F", "C"] as const)[i % 3] ?? "F", round: i + 1, how: i % 3 === 2 ? "passed" : "solved", points: 100, tier: i % 3 === 2 ? null : "SWISH", foresight: 0, links: [],
}));

export const roundView = (index: number): RoundView => ({ index, title: "", guesses: [], hints: [], links: [], chain: answersFor(index - 1), answer: null });
