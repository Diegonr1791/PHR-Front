import axios, { type InternalAxiosRequestConfig } from "axios";

import { getApiError } from "@/lib/api-error";

/**
 * Cliente HTTP de la API del PHR.
 * Siempre en el mismo origen: en local el proxy es Vite y en staging el Worker de Cloudflare,
 * así la cookie httpOnly de sesión viaja sin CORS.
 *
 * Protección CSRF (double submit): los métodos que modifican datos mandan en `X-CSRF-Token`
 * el valor de la cookie `csrf_token`. Si la cookie no existe se pide antes a `/v1/auth/csrf`.
 */
export const api = axios.create({
  baseURL: "/api",
  withCredentials: true,
  timeout: 70_000, // Render Free puede tardar cerca de un minuto en despertar.
  headers: { Accept: "application/json" },
});

export const CSRF_COOKIE = "csrf_token";
export const CSRF_HEADER = "X-CSRF-Token";
const CSRF_PATH = "/v1/auth/csrf";
const SAFE_METHODS = new Set(["get", "head", "options"]);

export function readCookie(name: string): string | null {
  const prefix = `${name}=`;
  const entry = document.cookie.split("; ").find((part) => part.startsWith(prefix));
  return entry ? decodeURIComponent(entry.slice(prefix.length)) : null;
}

// Si varias peticiones necesitan la cookie a la vez, comparten un solo pedido.
let pendingCsrf: Promise<void> | null = null;

function fetchCsrfToken(): Promise<void> {
  pendingCsrf ??= api
    .get(CSRF_PATH)
    .then(() => undefined)
    .finally(() => {
      pendingCsrf = null;
    });
  return pendingCsrf;
}

api.interceptors.request.use(async (config) => {
  const method = (config.method ?? "get").toLowerCase();
  if (!SAFE_METHODS.has(method)) {
    if (!readCookie(CSRF_COOKIE)) await fetchCsrfToken();
    const token = readCookie(CSRF_COOKIE);
    if (token) config.headers.set(CSRF_HEADER, token);
  }
  return config;
});

type RetriableConfig = InternalAxiosRequestConfig & { csrfRetried?: boolean };

// Si la cookie CSRF venció, se pide una nueva y se repite la petición una sola vez.
api.interceptors.response.use(undefined, async (error: unknown) => {
  const config = axios.isAxiosError(error)
    ? (error.config as RetriableConfig | undefined)
    : undefined;
  if (config && !config.csrfRetried && getApiError(error).code === "csrf_failed") {
    config.csrfRetried = true;
    await fetchCsrfToken();
    return api.request(config);
  }
  return Promise.reject(error);
});
