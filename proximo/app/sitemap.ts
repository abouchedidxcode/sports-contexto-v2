import type { MetadataRoute } from "next";
import { PLAYER_PAGES, playerPath } from "@/lib/seo/playerPages";
import { absoluteUrl } from "@/lib/seo/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: absoluteUrl("/"), changeFrequency: "daily", priority: 1 },
    { url: absoluteUrl("/how-to-play"), changeFrequency: "monthly", priority: 0.7 },
    { url: absoluteUrl("/games-like-poeltl"), changeFrequency: "monthly", priority: 0.7 },
    { url: absoluteUrl("/hoops/players"), changeFrequency: "monthly", priority: 0.6 },
    ...PLAYER_PAGES.map((page) => ({ url: absoluteUrl(playerPath(page.slug)), changeFrequency: "monthly" as const, priority: 0.5 })),
    { url: absoluteUrl("/legal"), changeFrequency: "monthly", priority: 0.3 },
  ];
}
