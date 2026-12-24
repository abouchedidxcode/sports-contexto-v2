import type { Metadata } from "next";
import type { ReactElement } from "react";
import { notFound } from "next/navigation";
import "../admin.css";
import { AnalyticsPanel } from "@/components/admin/AnalyticsPanel";
import { HealthPanel } from "@/components/admin/HealthPanel";
import { LoginForm } from "@/components/admin/LoginForm";
import { RoadmapPanel } from "@/components/admin/RoadmapPanel";
import { adminToken, isAdmin } from "@/lib/server/adminAuth";
import { loadAnalytics, parseRange } from "@/lib/server/adminData";
import { loadHealth } from "@/lib/server/adminHealth";
import { loadRoadmap } from "@/lib/server/roadmap";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Admin", robots: { index: false, follow: false } };

type Params = Promise<Record<string, string | string[] | undefined>>;
const first = (value: string | string[] | undefined): string | undefined => (Array.isArray(value) ? value[0] : value);

export default async function AdminPage({ searchParams }: { searchParams: Params }): Promise<ReactElement> {
  if (!adminToken()) notFound();
  const query = await searchParams;
  if (!(await isAdmin())) return <div className="admin"><LoginForm denied={first(query["login"]) === "denied"} /></div>;
  const range = parseRange(first(query["range"]));
  const [analytics, health] = await Promise.all([loadAnalytics(range), loadHealth()]);
  return (
    <div className="admin">
      <main>
        <header className="ad-top">
          <h1>Proximo Hoops admin</h1>
          <form method="post" action="/api/admin/logout"><button type="submit">Sign out</button></form>
        </header>
        <AnalyticsPanel data={analytics} range={range} />
        <HealthPanel health={health} />
        <RoadmapPanel columns={loadRoadmap()} />
      </main>
    </div>
  );
}
