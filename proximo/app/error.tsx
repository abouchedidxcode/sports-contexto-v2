"use client";

/** Last-resort screen: offers to clear this device's saved Proximo data, the only thing that can brick the app. */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }): React.ReactElement {
  const clear = (): void => {
    try {
      Object.keys(window.localStorage).filter((k) => k.startsWith("proximo:")).forEach((k) => window.localStorage.removeItem(k));
    } catch {
      /* storage unavailable */
    }
    reset();
    window.location.reload();
  };
  return (
    <main className="app">
      <h1 className="brand"><b>Proximo</b><span>Hoops</span></h1>
      <p className="error">Something went off the rails. Your saved data on this device may be out of date.</p>
      <p><button className="btn primary" onClick={reset}>Try again</button> <button className="btn" onClick={clear}>Reset saved data and reload</button></p>
    </main>
  );
}
