import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo/site";

/** Crawlers may index the public pages; the API routes hold the live puzzle and /admin is private; both stay out of search. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin"] }, sitemap: absoluteUrl("/sitemap.xml") };
}
