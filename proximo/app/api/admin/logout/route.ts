import { adminToken, sessionCookie } from "@/lib/server/adminAuth";

export async function POST(): Promise<Response> {
  if (!adminToken()) return new Response(null, { status: 404 });
  return new Response(null, { status: 303, headers: { Location: "/admin", "Cache-Control": "no-store", "Set-Cookie": sessionCookie("", 0) } });
}
