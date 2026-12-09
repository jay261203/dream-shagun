import { apiBase } from "@/lib/api-url";
import { createClient } from "@/lib/supabase/server";


function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
}

export { isId } from "@/lib/ids";

/** How long we wait for the API before telling the person to try again. Photo uploads get longer. */
const TIMEOUT_MS = { guest: 20_000, host: 30_000, upload: 60_000 };

/** A plain refusal with a message the page can show. */
export function refuse(status: number, detail: string): Response {
  return json({ detail }, status);
}

/**
 * True only when the request was made by a page of this same site. Browsers always send an Origin header on a
 * form or fetch POST, so a missing or different one is refused. Login cookies are already SameSite=Lax; this is a second lock.
 */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  let host: string;
  try {
    host = new URL(origin).host;
  } catch {
    return false;
  }
  const ours = [request.headers.get("host"), request.headers.get("x-forwarded-host"), new URL(request.url).host];
  return ours.includes(host);
}

/**
 * Pass a request to the FastAPI service as the signed-in family member. The browser only ever talks to this site,
 * so there is no cross-site setup to get wrong and the login token never reaches page scripts.
 * The API checks the token itself; we only refuse early when nobody is signed in.
 */
export async function forwardToApi(path: string, init: { method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; body?: string | ArrayBuffer; contentType?: string }): Promise<Response> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) return json({ detail: "Login required" }, 401);
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return json({ detail: "Login required" }, 401);

  let res: Response;
  let text: string;
  try {
    res = await fetch(`${apiBase()}${path}`, {
      method: init.method,
      headers: { Authorization: `Bearer ${session.access_token}`, ...(init.body ? { "Content-Type": init.contentType ?? "application/json" } : {}) },
      body: init.body,
      cache: "no-store",
      signal: AbortSignal.timeout(init.body instanceof ArrayBuffer ? TIMEOUT_MS.upload : TIMEOUT_MS.host),
    });
    // "No content" answers (a delete) must have no body at all.
    if (res.status === 204 || res.status === 205) return new Response(null, { status: res.status, headers: { "cache-control": "no-store" } });
    text = await res.text();
  } catch {
    return json({ detail: "The server is not reachable right now. Try again in a moment." }, 502);
  }

  return new Response(text, {
    status: res.status,
    headers: { "content-type": res.headers.get("content-type") ?? "application/json", "cache-control": "no-store" },
  });
}

/**
 * Pass a guest's request to the API. Guests have no login, so no token is sent; the API checks everything itself.
 * The visitor's address goes along in X-Forwarded-For so the API can slow down one visitor, not the whole wedding.
 */
export async function forwardPublic(request: Request, path: string, init: { method: "GET" | "POST" | "PUT"; body?: string }): Promise<Response> {
  const visitor = (request.headers.get("x-forwarded-for") ?? request.headers.get("x-real-ip") ?? "").split(",")[0].trim();
  // Server-only setting: lets the API believe the visitor's address because this web server sent it.
  const secret = process.env.API_PROXY_SECRET;
  let res: Response;
  let text: string;
  try {
    res = await fetch(`${apiBase()}${path}`, {
      method: init.method,
      headers: { ...(secret ? { "X-Proxy-Secret": secret } : {}), ...(init.body ? { "Content-Type": "application/json" } : {}), ...(visitor ? { "X-Forwarded-For": visitor } : {}) },
      body: init.body,
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS.guest),
    });
    text = await res.text();
  } catch {
    return json({ detail: "The server is not reachable right now. Please try again in a moment." }, 502);
  }
  return new Response(text, {
    status: res.status,
    headers: { "content-type": res.headers.get("content-type") ?? "application/json", "cache-control": "no-store" },
  });
}
