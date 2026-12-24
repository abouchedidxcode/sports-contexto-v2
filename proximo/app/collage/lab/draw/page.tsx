import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { DrawLab } from "./DrawLab";

export const metadata: Metadata = { title: "Drawing kit", robots: { index: false, follow: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

interface Props { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function DrawLabPage({ searchParams }: Props): Promise<React.ReactElement> {
  if (process.env.NODE_ENV === "production") notFound();
  const asked = await searchParams;
  const one = (key: string): string => { const value = asked[key]; return typeof value === "string" ? value : ""; };
  return <DrawLab show={one("show")} palette={one("palette")} />;
}
