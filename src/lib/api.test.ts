import {
  AxiosError,
  AxiosHeaders,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { api, CSRF_COOKIE, CSRF_HEADER } from "./api";

// Adaptador falso: registra las peticiones y responde sin red.
type Handler = (config: InternalAxiosRequestConfig) => AxiosResponse | AxiosError;
let calls: InternalAxiosRequestConfig[] = [];
const originalAdapter = api.defaults.adapter;

function respond(config: InternalAxiosRequestConfig, status: number, data: unknown = null) {
  const response = { status, statusText: "", data, headers: {}, config };
  if (status < 400) return response;
  return new AxiosError("Request failed", "ERR_BAD_REQUEST", config, null, response);
}

function useAdapter(handler: Handler) {
  const adapter: AxiosAdapter = async (config) => {
    calls.push(config);
    const result = handler(config);
    if (result instanceof AxiosError) throw result;
    return result;
  };
  api.defaults.adapter = adapter;
}

function setCookie(value: string | null) {
  document.cookie =
    value === null
      ? `${CSRF_COOKIE}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`
      : `${CSRF_COOKIE}=${value}; path=/`;
}

function csrfHeader(config: InternalAxiosRequestConfig | undefined) {
  return AxiosHeaders.from(config?.headers).get(CSRF_HEADER);
}

describe("api client CSRF", () => {
  beforeEach(() => {
    calls = [];
    setCookie(null);
  });
  afterEach(() => {
    api.defaults.adapter = originalAdapter;
    setCookie(null);
  });

  it("sends the cookie value in X-CSRF-Token on unsafe methods", async () => {
    setCookie("abc123");
    useAdapter((config) => respond(config, 204));

    await api.post("/v1/auth/logout");

    expect(calls).toHaveLength(1);
    expect(csrfHeader(calls[0])).toBe("abc123");
  });

  it("does not send the header on GET", async () => {
    setCookie("abc123");
    useAdapter((config) => respond(config, 200, {}));

    await api.get("/v1/users/me");

    expect(csrfHeader(calls[0])).toBeUndefined();
  });

  it("asks for the cookie first when it is missing", async () => {
    useAdapter((config) => {
      if (config.url === "/v1/auth/csrf") setCookie("fresh");
      return respond(config, config.url === "/v1/auth/csrf" ? 204 : 200, {});
    });

    await api.post("/v1/auth/login", { email: "a@b.com", password: "x" });

    expect(calls.map((c) => c.url)).toEqual(["/v1/auth/csrf", "/v1/auth/login"]);
    expect(csrfHeader(calls[1])).toBe("fresh");
  });

  it("renews the cookie and retries once on csrf_failed", async () => {
    setCookie("expired");
    useAdapter((config) => {
      if (config.url === "/v1/auth/csrf") {
        setCookie("renewed");
        return respond(config, 204);
      }
      const ok = csrfHeader(config) === "renewed";
      return respond(config, ok ? 200 : 403, ok ? {} : { code: "csrf_failed" });
    });

    await api.post("/v1/auth/logout");

    expect(calls.map((c) => c.url)).toEqual([
      "/v1/auth/logout",
      "/v1/auth/csrf",
      "/v1/auth/logout",
    ]);
  });

  it("does not retry forever if CSRF keeps failing", async () => {
    setCookie("x");
    useAdapter((config) =>
      respond(config, config.url === "/v1/auth/csrf" ? 204 : 403, { code: "csrf_failed" }),
    );

    await expect(api.post("/v1/auth/logout")).rejects.toBeInstanceOf(AxiosError);
    expect(calls.filter((c) => c.url === "/v1/auth/logout")).toHaveLength(2);
  });
});
