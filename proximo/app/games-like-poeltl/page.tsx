import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import { PageShell } from "@/components/seo/PageShell";
import { SITE_NAME, absoluteUrl, pageOpenGraph } from "@/lib/seo/site";

const TITLE = "Games like Poeltl: daily NBA puzzles";
const DESCRIPTION = "Finished today's Poeltl? Four daily games to play next, how each one works, and which to pick if you like guessing NBA players.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/games-like-poeltl" },
  openGraph: pageOpenGraph("/games-like-poeltl", `${TITLE} | ${SITE_NAME}`, DESCRIPTION),
};

interface Game { name: string; url: string; pitch: string; how: string; pick: string }

/** Facts checked against each game's own site on 2026-12-22. Recheck before editing. */
const GAMES: readonly Game[] = [
  {
    name: SITE_NAME, url: "/", pitch: "Seven hidden players in one connected chain.",
    how: "Name any NBA player, past or present. Each guess gets a rank that shows how much the two careers share, and says why. Solve one player and you see how the next one connects. Guesses are unlimited.",
    pick: "You like the \"wait, who else was on that team?\" part of being a fan. This one is ours, so weigh that accordingly.",
  },
  {
    name: "Immaculate Grid", url: "https://www.immaculategrid.com/basketball/mens", pitch: "A three-by-three grid from Sports Reference.",
    how: "Each square needs a player who fits both its row and its column, such as two teams. You get nine guesses for nine squares, and a player cannot be used twice.",
    pick: "You want to show off a deep cut rather than find a hidden name.",
  },
  {
    name: "HoopGrids", url: "https://www.hoopgrids.com", pitch: "Another daily NBA grid.",
    how: "Fill the grid with past and present players. A new one goes up every day at 8 PM Eastern.",
    pick: "You want a second grid in the evening.",
  },
  {
    name: "Contexto", url: "https://contexto.me", pitch: "Warmer and colder, but for words.",
    how: "Find a secret word. Every guess gets a number showing how close it is in meaning, and there is no limit on guesses. No basketball involved.",
    pick: "You like getting warmer more than you like sports.",
  },
];

const listSchema = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: TITLE,
  itemListElement: GAMES.map((game, index) => ({ "@type": "ListItem", position: index + 1, name: game.name, url: game.url.startsWith("/") ? absoluteUrl(game.url) : game.url })),
};

function GameLink({ game }: { game: Game }): React.ReactElement {
  return game.url.startsWith("/") ? <Link href={game.url}>{game.name}</Link> : <a href={game.url} rel="noopener">{game.name}</a>;
}

export default function GamesLikePoeltlPage(): React.ReactElement {
  return (
    <PageShell title="Games like Poeltl" intro="Poeltl gives you one player a day. If you are done by breakfast, here are four more daily games worth a spot in the rotation.">
      <JsonLd data={listSchema} />
      <h2>How Poeltl works</h2>
      <p><a href="https://poeltl.nbpa.com" rel="noopener">Poeltl</a> is the players&apos; association guessing game. You get eight guesses at one mystery NBA player, and each guess is compared on things like team, position, height, age and jersey number. A new player arrives every day at midnight Eastern.</p>
      <h2>Quick comparison</h2>
      <table className="info-table">
        <thead><tr><th scope="col">Game</th><th scope="col">You are finding</th><th scope="col">Guesses</th></tr></thead>
        <tbody>
          <tr><td>Poeltl</td><td>One NBA player</td><td>8</td></tr>
          <tr><td>Proximo Hoops</td><td>Seven connected NBA players</td><td>Unlimited</td></tr>
          <tr><td>Immaculate Grid</td><td>Nine players who fit a grid</td><td>9</td></tr>
          <tr><td>HoopGrids</td><td>Players who fit a grid</td><td>See site</td></tr>
          <tr><td>Contexto</td><td>One secret word</td><td>Unlimited</td></tr>
        </tbody>
      </table>
      <h2>Four to try next</h2>
      {GAMES.map((game) => (
        <section key={game.name}>
          <h3><GameLink game={game} /></h3>
          <p>{game.pitch} {game.how}</p>
          <p><strong>Pick it if:</strong> {game.pick}</p>
        </section>
      ))}
      <h2>What makes Proximo Hoops different from Poeltl?</h2>
      <p>Poeltl compares attributes, so you narrow it down by height, age and division. Proximo Hoops compares careers, so you get there through teammates, teams and eras. Retired players count too, and each answer leads to the next. <Link href="/how-to-play">See how to play</Link>.</p>
      <p className="info-dim">Proximo Hoops is independent and not affiliated with any other game on this page. Rules were checked in December 2026 and can change.</p>
    </PageShell>
  );
}
