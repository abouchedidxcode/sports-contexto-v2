import type { Metadata, Viewport } from "next";
import { CollageApp } from "@/collage/app/CollageApp";
import "./collage.css";

export const metadata: Metadata = { title: "Proximo Hoops", robots: { index: false, follow: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#1b1917", interactiveWidget: "overlays-content" };

export default function CollagePage(): React.ReactElement {
  return <CollageApp />;
}
