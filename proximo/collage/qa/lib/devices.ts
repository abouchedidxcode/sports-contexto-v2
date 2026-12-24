/** The windows the game is judged in. Phone pixel ratio is 2 because the stage caps it there and it keeps recordings at full rate. */
export interface Device {
  name: string;
  width: number;
  height: number;
  scale: number;
  touch: boolean;
  /** Notch and home bar, used when a run asks for them. */
  safe?: { top: number; bottom: number; left: number; right: number };
}

const phone = (name: string, width: number, height: number): Device => ({ name, width, height, scale: 2, touch: true, safe: { top: 47, bottom: 34, left: 0, right: 0 } });

export const DEVICES = {
  phone: phone("phone", 390, 844),
  small: { ...phone("small", 360, 640), safe: { top: 24, bottom: 0, left: 0, right: 0 } },
  large: phone("large", 430, 932),
  tablet: { name: "tablet", width: 768, height: 1024, scale: 2, touch: true, safe: { top: 24, bottom: 20, left: 0, right: 0 } },
  wide: { name: "wide", width: 1024, height: 768, scale: 2, touch: true, safe: { top: 24, bottom: 20, left: 0, right: 0 } },
  /** What Safari leaves of an iPhone 14 to 16 between its bars, at the pixel ratio of those phones. */
  iphone: { name: "iphone", width: 390, height: 664, scale: 3, touch: true },
  desktop: { name: "desktop", width: 1440, height: 900, scale: 1, touch: false },
} satisfies Record<string, Device>;

export type DeviceName = keyof typeof DEVICES;
export const DEVICE_NAMES = Object.keys(DEVICES) as DeviceName[];

export function deviceNamed(name: string): Device {
  const found = (DEVICES as Record<string, Device>)[name];
  if (!found) throw new Error(`Unknown device "${name}". Use one of: ${DEVICE_NAMES.join(", ")}`);
  return found;
}

export const SAFARI_AGENT = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";

/** What a phone's browser says it is. Without it the page believes it is on a Mac. */
export const phoneAgent = (chrome: string): string => `Mozilla/5.0 (Linux; Android 15; Pixel 8a) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chrome.split(".")[0]}.0.0.0 Mobile Safari/537.36`;
