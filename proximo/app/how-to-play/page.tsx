import type { Metadata } from "next";
import { JsonLd } from "@/components/seo/JsonLd";
import { SITE_NAME, pageOpenGraph } from "@/lib/seo/site";
import { PageShell } from "@/components/seo/PageShell";
import { FAQ } from "@/lib/seo/faq";
import { BENCHMARK, FORESIGHT_BONUS, MAX_TOTAL, SHOT_CLOCK_REBOUND_SECONDS, SHOT_CLOCK_SECONDS, SHOT_TIERS } from "@/engine/scoring";
import { formatPoints } from "@/lib/shared/format";

const TITLE = "How to play";
const DESCRIPTION = "Learn how to play Proximo Hoops: name seven mystery NBA players in one connected chain, use the rank to get closer, and take a hint when you are stuck.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/how-to-play" },
  openGraph: pageOpenGraph("/how-to-play", `${TITLE} | ${SITE_NAME}`, DESCRIPTION),
};

const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ.map((item) => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } })),
};

export default function HowToPlayPage(): React.ReactElement {
  return (
    <PageShell title="How to play Proximo Hoops" intro="Proximo Hoops is a calm daily NBA puzzle about memory and intuition. Name the mystery player, then follow the clues to the next one.">
      <JsonLd data={faqSchema} />
      <h2>The goal</h2>
      <p>Solve seven mystery NBA players. They form one connected chain, from easy to hard: the first are popular names and each player after is a deeper cut than the last. Solve one and the game shows how the next player connects to someone you have already solved. That connection is your starting clue. Now and then a player is also linked to an earlier one, not just the player before, and the game labels that extra connection.</p>
      <h2>Making a guess</h2>
      <p>Type any NBA player: full name, last name or nickname. You can guess as many times as you like. Every guess gets a rank. Rank #1 is the mystery player, and the lower the number, the closer you are. Each guess also says why it is close, such as shared teams or overlapping eras.</p>
      <h2>Hints and points</h2>
      <p>Each player has a {SHOT_CLOCK_SECONDS}-second shot clock. When it runs out, the next hint drops and the clock starts again, up to three hints after the free opening clue. Every guess is like an offensive rebound: if fewer than {SHOT_CLOCK_REBOUND_SECONDS} seconds are left, the clock goes back up to {SHOT_CLOCK_REBOUND_SECONDS}. You can also take the next hint early. The fewer hints showing when you find the player, the more points: {SHOT_TIERS.map((t) => `${t.label} ${t.points}`).join(", ")}. Guesses are unlimited, and the clock pauses while the game is hidden. If you are stuck you can pass a player for 0 points and carry on with the chain.</p>
      <p>Seven players are worth up to {formatPoints(MAX_TOTAL)}. Think of it like a basketball score: {formatPoints(BENCHMARK)} is a great night, and getting past it is the achievement.</p>
      <p>Foresight: if you guess a player who turns up later in the chain, at least two players before you reach him, the game tells you when that round ends that one of your guesses appears later on, but not which one. When you reach him and find him, you earn {FORESIGHT_BONUS} bonus points. The very next player does not count, because each player is linked to the one before.</p>
      <h2>The daily chain and random chains</h2>
      <p>The daily chain is the same seven players for everyone, and a new one unlocks at midnight Eastern. Once you finish it you can play random chains for practice. Your streak counts days in a row that you finish the daily chain.</p>
      <h2>Frequently asked questions</h2>
      {FAQ.map((item) => (
        <section key={item.question}>
          <h3>{item.question}</h3>
          <p>{item.answer}</p>
        </section>
      ))}
    </PageShell>
  );
}
