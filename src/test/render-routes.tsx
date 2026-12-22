import { AxiosError, AxiosHeaders } from "axios";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";

import { routes } from "@/app/router";
import type { AuthConfig, UserMe } from "@/features/auth/types";

export function makeUser(overrides: Partial<UserMe> = {}): UserMe {
  return {
    id: "8b6c1a52-0000-4000-8000-000000000001",
    email: "ana@ejemplo.com",
    full_name: "Ana Pérez",
    avatar_url: null,
    role: "user",
    auth_provider: "local",
    has_password: true,
    must_change_password: false,
    consent_required: false,
    ...overrides,
  };
}

export function makeConfig(overrides: Partial<AuthConfig> = {}): AuthConfig {
  return {
    registration_enabled: true,
    google_client_id: null,
    terms_version: "2026-12",
    ...overrides,
  };
}

/** Renderiza las rutas reales de la app en una dirección, con un QueryClient limpio. */
export function renderRoute(path: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return { router, queryClient };
}

/** Error de la API con el formato del contrato, como lo entrega Axios. */
export function apiError(status: number, code: string, extra: Record<string, unknown> = {}) {
  const config = { headers: new AxiosHeaders() };
  return new AxiosError("Request failed", "ERR_BAD_REQUEST", config, null, {
    status,
    statusText: "",
    data: { code, message: "x", ...extra },
    headers: {},
    config,
  });
}
