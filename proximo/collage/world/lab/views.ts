import type { Shot, StageFrame } from "../../contract";
import { HOME_SHOT } from "../../engine/rig";

export type ViewName = "home" | "rim" | "low" | "wide" | "floor" | "top";

/** What the interface covers in play, phone and wide screen. */
export function playFrame(): StageFrame {
  const [width, height] = [window.innerWidth, window.innerHeight];
  const wide = width >= 900;
  return { width, height, top: wide ? 70 : 60, right: 0, bottom: wide ? 210 : 260, left: 0, keyboard: false };
}
export const bareFrame = (): StageFrame => ({ width: window.innerWidth, height: window.innerHeight, top: 0, right: 0, bottom: 0, left: 0, keyboard: false });

export function shotOf(view: ViewName): Shot {
  const wide = window.innerWidth >= 900;
  const home: Shot = wide ? { ...HOME_SHOT, target: [0, 1.4, 4], width: 16, height: 9.2, pitch: 22 } : HOME_SHOT;
  switch (view) {
    case "home": return home;
    case "rim": return { ...home, target: [0, 1.9, 1.2], width: 6, height: 7, pitch: home.pitch - 4 };
    case "low": return { ...home, target: [0, 2.6, -0.5], width: 8.5, height: 8, pitch: 8, yaw: -10 };
    case "wide": return { ...home, target: [0, 1.5, 3], width: 27, height: 20, pitch: 26 };
    case "floor": return { ...home, target: [1.5, 0, 6.5], width: 3.4, height: 4, pitch: 30, yaw: 6 };
    case "top": return { ...home, target: [0, 0, 3.6], width: 18, height: 23, pitch: 84 };
  }
}
