"use client";
import { useEffect, useState } from "react";
import { createCast } from "@/collage/cast";
import { createChoreographer } from "@/collage/director";
import { LabCanvas } from "@/collage/engine/LabCanvas";
import { createWorld } from "@/collage/world";
import type { CreateFigureFactory } from "@/collage/contract";
import type { LabStage } from "@/collage/engine/lab";
import { tune } from "./people";
import { SCENES, type Actions } from "./scenes";

/** What the interface covers in the real game, so placing is judged with the same free space. */
const covered = (): { top: number; right: number; bottom: number; left: number } =>
  window.innerWidth > window.innerHeight ? { top: 84, right: Math.min(420, window.innerWidth * 0.3), bottom: 40, left: 0 } : { top: 92, right: 0, bottom: Math.min(248, window.innerHeight * 0.3), left: 0 };

/** Bodies by another maker than the one the engine chose, with `?figures=plain`. */
const MAKERS: Record<string, () => Promise<{ createFigureFactory: CreateFigureFactory }>> = { plain: () => import("@/collage/figure") };
/** Scenes that stand on a real court. The others are looked at on their own. */
const ON_COURT = new Set(["row", "game"]);
/** Scenes the real director plays. */
const DIRECTED = new Set(["game"]);

declare global { interface Window { __castLab?: Actions } }

const button = { padding: "5px 9px", border: 0, background: "#f4e9d0", color: "#17120f", font: "13px system-ui", cursor: "pointer" } as const;

/** Pick a scene with ?scene=name and its settings with more parameters. `?bare=1` hides the buttons for captures, which press them through `window.__castLab`. */
export function CastLab(): React.ReactElement {
  const [scene, setScene] = useState<string | null>(null);
  const [actions, setActions] = useState<Actions>({});
  const [bare, setBare] = useState(true);
  const [figures, setFigures] = useState<{ make?: CreateFigureFactory } | null>(null);
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    setBare(query.get("bare") === "1");
    setScene(query.get("scene") ?? "poses");
    const maker = MAKERS[query.get("figures") ?? ""];
    if (maker) void maker().then((found) => setFigures({ make: found.createFigureFactory })); else setFigures({});
  }, []);
  const begin = (stage: LabStage): (() => void) => {
    const query = new URLSearchParams(window.location.search);
    tune(query);
    const size = { width: window.innerWidth, height: window.innerHeight };
    stage.resize({ ...size, ...(query.get("full") === "1" ? { top: 0, right: 0, bottom: 0, left: 0 } : covered()), keyboard: false });
    const start = SCENES[scene ?? "poses"] ?? SCENES.poses;
    /* React mounts twice while developing. The stage that goes again at once must not draw, both share one graphics context. */
    const first = setTimeout(() => { void start?.(stage, query).then((found) => { setActions(found); window.__castLab = found; document.body.dataset.ready = "1"; }); }, 0);
    return () => clearTimeout(first);
  };
  return (
    <div className="cg" style={{ position: "fixed", inset: 0, background: "#1b1917" }}>
      {scene && figures && <LabCanvas parts={{ cast: createCast, ...(ON_COURT.has(scene) ? { world: createWorld } : {}), ...(DIRECTED.has(scene) ? { choreographer: createChoreographer } : {}), ...(figures.make ? { figures: figures.make } : {}) }} onStage={begin} />}
      {!bare && (
        <nav style={{ position: "absolute", left: 6, right: 6, bottom: 6, display: "flex", gap: 5, flexWrap: "wrap" }}>
          {Object.keys(SCENES).map((name) => <a key={name} href={`?scene=${name}`} style={{ ...button, background: name === scene ? "#f2661f" : "#ddd0b4", textDecoration: "none" }}>{name}</a>)}
          {Object.entries(actions).map(([name, act]) => <button key={name} type="button" style={button} onClick={act}>{name}</button>)}
        </nav>
      )}
    </div>
  );
}
