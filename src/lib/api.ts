import axios from "axios";

/**
 * HTTP client for the PHR API.
 * Always same-origin: Vite proxies /api in local and the Cloudflare Worker does it in staging,
 * so the httpOnly session cookie travels without CORS.
 */
export const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
  timeout: 70_000, // Render Free can take ~1 minute to wake up.
  headers: { Accept: "application/json" },
});
