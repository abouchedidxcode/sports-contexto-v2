"use client";
import { useEffect, useRef, useState } from "react";
import { startBench } from "./bench";
import { SCENES } from "./scenes";

/** Pick a scene with ?scene=name. Captures step the clock by hand with ?hand=1 and window.__paper.step(seconds). */
export function PaperLab(): React.ReactElement {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [scene, setScene] = useState("");
  const [bare, setBare] = useState(true);
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const name = query.get("scene") ?? "figures";
    setScene(name);
    setBare(query.get("bare") === "1");
    const surface = canvas.current;
    if (!surface) return undefined;
    return startBench(surface, name, query);
  }, []);
  return (
    <div className="cg" style={{ position: "fixed", inset: 0, background: "#1b1917" }}>
      <canvas ref={canvas} style={{ width: "100%", height: "100%", display: "block" }} />
      {!bare && (
        <nav style={{ position: "absolute", left: 8, top: 8, display: "flex", gap: 8, flexWrap: "wrap", font: "14px system-ui" }}>
          {Object.keys(SCENES).map((name) => <a key={name} href={`?scene=${name}`} style={{ padding: "6px 10px", background: name === scene ? "#f2661f" : "#f4e9d0", color: "#17120f" }}>{name}</a>)}
        </nav>
      )}
    </div>
  );
}
