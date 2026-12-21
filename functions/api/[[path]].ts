/**
 * Cloudflare Pages Function: same-origin proxy to the PHR API on Render.
 *
 *   https://<project>.pages.dev/api/<path>  ->  ${BACKEND_URL}/<path>
 *
 * Keeps the session cookie first-party (no CORS, no third-party cookies) and adds
 * X-Proxy-Secret so the backend only accepts traffic coming through here.
 */

interface Env {
  BACKEND_URL: string;
  PROXY_SECRET: string;
}

// Hop-by-hop or Cloudflare-managed headers that must not be forwarded.
const STRIP_REQUEST_HEADERS = ["host", "connection", "cf-connecting-ip", "x-proxy-secret"];

export const onRequest: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.BACKEND_URL || !env.PROXY_SECRET) {
    return Response.json({ detail: "proxy_not_configured" }, { status: 500 });
  }

  const incoming = new URL(request.url);
  const target = new URL(env.BACKEND_URL);
  target.pathname = incoming.pathname.replace(/^\/api/, "") || "/";
  target.search = incoming.search;

  const headers = new Headers(request.headers);
  for (const name of STRIP_REQUEST_HEADERS) headers.delete(name);
  headers.set("X-Proxy-Secret", env.PROXY_SECRET);
  const clientIp = request.headers.get("CF-Connecting-IP");
  if (clientIp) headers.set("X-Forwarded-For", clientIp);
  headers.set("X-Forwarded-Proto", "https");

  try {
    const upstream = await fetch(target, {
      method: request.method,
      headers,
      body: ["GET", "HEAD"].includes(request.method) ? undefined : request.body,
      redirect: "manual",
    });
    // Pass the response through untouched, including Set-Cookie (no Domain attribute,
    // so the browser scopes it to the pages.dev origin).
    return new Response(upstream.body, upstream);
  } catch {
    return Response.json({ detail: "backend_unreachable" }, { status: 502 });
  }
};
