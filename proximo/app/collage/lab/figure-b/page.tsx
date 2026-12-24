"use client";
import { useEffect, useRef, type ReactElement } from "react";
import { sheet } from "./sheets";

export default function FigureLab(): ReactElement | null {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(():void=>{
    const canvas=ref.current;
    if(!canvas||canvas.dataset.ready) return;
    canvas.dataset.ready="drawing";
    void sheet(canvas,new URLSearchParams(location.search).get("sheet")??"first");
  },[]);
  return process.env.NODE_ENV==="production"?null:<canvas ref={ref} style={{width:"min(100vw,140vh)"}}/>;
}
