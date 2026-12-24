import type { Shot, StageFrame } from "../../contract";
import { restShot } from "../../director/shots";

export type ViewName = "home" | "rim" | "low" | "wide" | "floor" | "top";

/** What the interface covers in play, phone and wide screen. */
export function playFrame(): StageFrame {
  const [width, height] = [window.innerWidth, window.innerHeight];
  const wide = width >= 900;
  return { width, height, top: wide ? 70 : 60, right: 0, bottom: wide ? 210 : 260, left: 0, keyboard: false };
}
/** The title page: the name of the game on top and a torn black sheet with the button at the bottom, as the interface lays them out. */
export function titleFrame(): StageFrame {
  const [width, height] = [window.innerWidth, window.innerHeight];
  const wide = width >= 900;
  return { width, height, top: wide ? 230 : 192, right: 0, bottom: wide ? 345 : 304, left: 0, keyboard: false };
}
export const bareFrame = (): StageFrame => ({ width: window.innerWidth, height: window.innerHeight, top: 0, right: 0, bottom: 0, left: 0, keyboard: false });

export function shotOf(view: ViewName): Shot {
  const home = restShot(playFrame());
  switch (view) {
    case "home": return home;
    case "rim": return { ...home, target: [0, 1.9, 1.2], width: 5, height: 6, pitch: home.pitch - 5 };
    case "low": return { ...home, target: [0, 2.6, -0.5], width: 8.5, height: 8, pitch: 8, yaw: -10 };
    case "wide": return { ...home, target: [0, 1.5, 3], width: 27, height: 20, pitch: 26 };
    case "floor": return { ...home, target: [1.5, 0, 6.5], width: 3.4, height: 4, pitch: 30, yaw: 6 };
    case "top": return { ...home, target: [0, 0, 3.6], width: 18, height: 23, pitch: 84 };
  }
}
