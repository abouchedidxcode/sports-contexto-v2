import { adminToken, makeSession, sessionCookie, tokenMatches } from "@/lib/server/adminAuth";
import { limited } from "@/lib/server/http";

const MAX_BODY_BYTES = 2048;
const redirect = (to: string, cookie?: string): Response =>
  new Response(null, { status: 303, headers: { Location: to, "Cache-Control": "no-store", ...(cookie ? { "Set-Cookie": cookie } : {}) } });

async function submittedToken(req: Request): Promise<string> {
  try {
    if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return "";
    const value = (await req.formData()).get("token");
    return typeof value === "string" ? value.slice(0, 512) : "";
  } catch {
    return "";
  }
}

/** Form login. 404 when ADMIN_TOKEN is unset; strictly rate limited; the failure message never says which part differed. */
export async function POST(req: Request): Promise<Response> {
  const token = adminToken();
  if (!token) return new Response(null, { status: 404 });
  if (limited(req, 10, "admin-login")) return new Response("Too many attempts. Try again in a minute.", { status: 429, headers: { "Retry-After": "60", "Cache-Control": "no-store" } });
  const submitted = await submittedToken(req);
  if (!submitted || !tokenMatches(submitted, token)) return redirect("/admin?login=denied");
  return redirect("/admin", sessionCookie(makeSession(token)));
}
