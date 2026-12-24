import type { NextConfig } from "next";
import { REDIRECTS } from "./lib/seo/redirects";

const dev = process.env["NODE_ENV"] !== "production";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://www.googletagmanager.com${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://www.google-analytics.com https://www.googletagmanager.com",
  "font-src 'self'",
  "connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false,
  agentRules: false,
  // Next.js security advisories: `next upgrade --agent` targets the latest safe release in the current major.
  experimental: { agentUpgrade: "security" },
  outputFileTracingIncludes: {
    "/api/gauntlet": ["./data/pack/pack.json", "./data/pack/gauntlet-bands.json"],
    "/api/gauntlet/practice": ["./data/pack/pack.json", "./data/pack/gauntlet-bands.json"],
    "/api/guess": ["./data/pack/pack.json", "./data/pack/gauntlet-bands.json"],
    "/api/hint": ["./data/pack/pack.json", "./data/pack/gauntlet-bands.json"],
    "/admin": ["./data/pack/pack.json", "./data/pack/answer-pools.json", "./data/pack/gauntlet-bands.json", "./data/admin/roadmap.json"],
    "/api/reveal": ["./data/pack/pack.json", "./data/pack/gauntlet-bands.json"],
  },
  async redirects() {
    return REDIRECTS.map((redirect) => ({ ...redirect }));
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
