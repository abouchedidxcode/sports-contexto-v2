import Link from "next/link";

/** For visitors who came from a search and have never seen the game. */
export function PlayPitch(): React.ReactElement {
  return (
    <aside className="play-pitch" aria-label="About the game">
      <p><strong>Think you know your NBA players?</strong> Name seven mystery players, each connected to the last. Free, no account, new every day.</p>
      <Link href="/" className="btn big go">Play Proximo Hoops</Link>
    </aside>
  );
}
