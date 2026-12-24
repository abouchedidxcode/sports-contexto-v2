import { drawSlide, slideLayout, SLIDE_HEIGHT, SLIDE_WIDTH, type SlideData } from "./shareImage";

const LOGO_SRC = "/images/proximo-logo.webp";

/** Waits for the arcade fonts so the canvas does not fall back to a system face. Never throws. */
export async function waitForFonts(): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return;
  try {
    await Promise.all(['40px "Press Start 2P"', '700 40px "Chakra Petch"', '500 40px "Chakra Petch"'].map((font) => document.fonts.load(font)));
  } catch {
    return;
  }
}

/** Loads the same-origin logo, or null if it cannot be read (the slide still draws without it). */
export function loadLogo(): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = (): void => resolve(image);
    image.onerror = (): void => resolve(null);
    image.src = LOGO_SRC;
  });
}

/** Renders the 1080x1920 slide to a PNG, or null when the browser cannot produce one. */
export async function renderSlide(data: SlideData): Promise<Blob | null> {
  await waitForFonts();
  const logo = await loadLogo();
  const canvas = document.createElement("canvas");
  canvas.width = SLIDE_WIDTH;
  canvas.height = SLIDE_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const aspect = logo && logo.naturalWidth > 0 ? logo.naturalHeight / logo.naturalWidth : 0.42;
  drawSlide(ctx, data, logo, slideLayout(aspect));
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob), "image/png"));
}

/** Saves the PNG through a temporary download link. */
export function downloadPng(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export type ImageOutcome = "shared" | "saved" | "cancelled" | "unavailable";

/** Shares the slide through the share sheet when files are supported, otherwise saves it. */
export async function shareOrSaveImage(data: SlideData, filename: string, text: string): Promise<ImageOutcome> {
  const blob = await renderSlide(data);
  if (!blob) return "unavailable";
  const file = new File([blob], filename, { type: "image/png" });
  if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
    const withText = navigator.canShare({ files: [file], text });
    try {
      await navigator.share(withText ? { files: [file], text } : { files: [file] });
      return "shared";
    } catch (error) {
      if ((error as { name?: string }).name === "AbortError") return "cancelled";
    }
  }
  downloadPng(blob, filename);
  return "saved";
}
