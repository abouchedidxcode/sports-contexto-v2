"use client";
import { useEffect, useState } from "react";
import { createCast } from "@/collage/cast";
import { createChoreographer } from "@/collage/director";
import { LabCanvas } from "@/collage/engine/LabCanvas";
import type { LabStage } from "@/collage/engine/lab";
import { createFigureFactory } from "@/collage/figure-c";
import { inkFaces } from "@/collage/figure-c/lab/inkFaces";
import { createWorld } from "@/collage/world";
import { tune } from "../cast/people";
import { SCENES } from "../cast/scenes";

/** Takes the scenes and settings of the cast's lab: ?scene=row|game|poses|faces. `?faces=photo` leaves the photos as they are. */
export function FigureCLab(): React.ReactElement {
  const [scene, setScene] = useState<string | null>(null);
  useEffect(() => { setScene(new URLSearchParams(window.location.search).get("scene") ?? "row"); }, []);
  const begin = (stage: LabStage): (() => void) => {
    const query = new URLSearchParams(window.location.search);
    tune(query);
    const portrait = window.innerWidth <= window.innerHeight;
    const covered = query.get("full") === "1" ? { top: 0, right: 0, bottom: 0, left: 0 } : portrait ? { top: 92, right: 0, bottom: Math.min(248, window.innerHeight * 0.3), left: 0 } : { top: 84, right: 420, bottom: 40, left: 0 };
    stage.resize({ width: window.innerWidth, height: window.innerHeight, ...covered, keyboard: false });
    const start = async (): Promise<void> => {
      if (query.get("faces") !== "photo") await inkFaces(stage.context);
      await SCENES[scene ?? "row"]?.(stage, query);
      document.body.dataset.ready = "1";
    };
    /* React mounts twice while developing. The stage that goes again at once must not draw. */
    const first = setTimeout(() => void start(), 0);
    return () => clearTimeout(first);
  };
  if (!scene) return <div />;
  return <LabCanvas parts={{ cast: createCast, figures: createFigureFactory, ...(scene === "row" || scene === "game" ? { world: createWorld } : {}), ...(scene === "game" ? { choreographer: createChoreographer } : {}) }} onStage={begin} />;
}
