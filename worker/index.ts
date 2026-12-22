/**
 * Worker de Cloudflare de PHR-Front (assets estáticos + proxy de la API en el mismo origen).
 *
 * - `/api/*` pasa primero por acá (ver `run_worker_first` en wrangler.jsonc) y se reenvía a
 *   `${BACKEND_URL}/<ruta>` con `X-Proxy-Secret`. Así la cookie de sesión es de primera parte
 *   (sin CORS ni cookies de terceros) y el backend solo acepta tráfico que pasó por acá.
 * - Todo lo demás lo sirve el binding de assets desde `dist/`; las rutas desconocidas caen en
 *   index.html (`not_found_handling: single-page-application`).
 */

interface Env {
  ASSETS: Fetcher;
  BACKEND_URL: string;
  PROXY_SECRET: string;
}

// Headers hop-by-hop o que maneja Cloudflare: no se reenvían.
const STRIP_REQUEST_HEADERS = ["host", "connection", "cf-connecting-ip", "x-proxy-secret"];
// Headers de Render que solo cuentan detalles del servidor: no llegan al navegador.
const STRIP_RESPONSE_HEADERS = ["x-render-origin-server", "rndr-id"];

async function proxyToBackend(request: Request, env: Env): Promise<Response> {
  if (!env.BACKEND_URL || !env.PROXY_SECRET) {
    return Response.json(
      { code: "proxy_not_configured", message: "El proxy no está configurado." },
      { status: 500 },
    );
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
    // La respuesta pasa tal cual, Set-Cookie y headers de seguridad incluidos (la cookie va
    // sin atributo Domain, así el navegador la asocia a este origen).
    const response = new Response(upstream.body, upstream);
    for (const name of STRIP_RESPONSE_HEADERS) response.headers.delete(name);
    return response;
  } catch {
    return Response.json(
      { code: "backend_unreachable", message: "No pudimos llegar al servidor." },
      { status: 502 },
    );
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
