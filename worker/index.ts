/**
 * Cloudflare Worker for PHR-Front (static assets + same-origin API proxy).
 *
 * - `/api/*` runs here first (see `run_worker_first` in wrangler.jsonc) and is proxied to
 *   `${BACKEND_URL}/<path>` with `X-Proxy-Secret`, so the session cookie stays first-party
 *   (no CORS, no third-party cookies) and the backend only accepts traffic coming through here.
 * - Everything else is served from `dist/` by the assets binding; unknown routes fall back
 *   to index.html (`not_found_handling: single-page-application`).
 */

interface Env {
  ASSETS: Fetcher;
  BACKEND_URL: string;
  PROXY_SECRET: string;
}

// Hop-by-hop or Cloudflare-managed headers that must not be forwarded.
const STRIP_REQUEST_HEADERS = ["host", "connection", "cf-connecting-ip", "x-proxy-secret"];

async function proxyToBackend(request: Request, env: Env): Promise<Response> {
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
    // so the browser scopes it to this origin).
    return new Response(upstream.body, upstream);
  } catch {
    return Response.json({ detail: "backend_unreachable" }, { status: 502 });
  }
}

export default {
  async fetch(request, env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === "/api" || pathname.startsWith("/api/")) {
      return proxyToBackend(request, env);
    }
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
