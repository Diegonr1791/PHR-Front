import { act, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError } from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { WAKING_DELAY_MS } from "@/components/page-status";
import * as adminApi from "@/features/admin/api";
import * as authApi from "@/features/auth/api";
import { makeConfig, makeUser, renderRoute } from "@/test/render-routes";

describe("protected routes", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authApi, "getAuthConfig").mockResolvedValue(makeConfig());
  });
  afterEach(() => vi.useRealTimers());

  it("sends visitors without a session to the login", async () => {
    vi.spyOn(authApi, "getCurrentUser").mockResolvedValue(null);

    const { router } = renderRoute("/perfil");

    expect(await screen.findByRole("heading", { name: "Ingresar" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/ingresar");
    expect(router.state.location.state).toEqual({ from: "/perfil" });
  });

  it("shows the app with the sidebar to a logged-in user", async () => {
    vi.spyOn(authApi, "getCurrentUser").mockResolvedValue(makeUser());

    renderRoute("/");

    expect(await screen.findByRole("heading", { name: "Mi historia" })).toBeInTheDocument();
    const nav = screen.getByRole("navigation", { name: "Principal" });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Mi historia" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(screen.getByText("Ana Pérez")).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "Administración" })).not.toBeInTheDocument();
  });

  it("shows the administration section only to admins", async () => {
    vi.spyOn(authApi, "getCurrentUser").mockResolvedValue(makeUser({ role: "admin" }));
    vi.spyOn(adminApi, "listUsers").mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      page_size: 20,
    });

    renderRoute("/admin/usuarios");

    expect(await screen.findByRole("heading", { name: "Usuarios" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Usuarios" })).toBeInTheDocument();
    expect(screen.getByText("Administrador")).toBeInTheDocument();
  });

  it("blocks the administration for regular users", async () => {
    vi.spyOn(authApi, "getCurrentUser").mockResolvedValue(makeUser());

    renderRoute("/admin/usuarios");

    expect(
      await screen.findByRole("heading", { name: "No tenés acceso a esta sección" }),
    ).toBeInTheDocument();
  });

  it.each([
    [{ consent_required: true }, "/consentimiento", "Antes de seguir"],
    [{ must_change_password: true }, "/cambiar-contrasena", "Elegí una contraseña nueva"],
  ])("resolves pending accounts first (%o)", async (overrides, path, heading) => {
    vi.spyOn(authApi, "getCurrentUser").mockResolvedValue(makeUser(overrides));

    const { router } = renderRoute("/");

    expect(await screen.findByRole("heading", { name: heading })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(path);
  });

  it("explains that the server is waking up when the session takes long", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.spyOn(authApi, "getCurrentUser").mockReturnValue(new Promise(() => {}));

    renderRoute("/");

    expect(screen.getByRole("status")).toHaveTextContent("Cargando…");
    await act(async () => {
      vi.advanceTimersByTime(WAKING_DELAY_MS);
    });
    expect(screen.getByRole("status")).toHaveTextContent("Iniciando el servidor");
  });

  it("shows a friendly error and lets the user retry", async () => {
    const getCurrentUser = vi
      .spyOn(authApi, "getCurrentUser")
      .mockRejectedValueOnce(new AxiosError("Network Error", "ERR_NETWORK"))
      .mockResolvedValueOnce(makeUser());

    renderRoute("/");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      /No pudimos conectarnos con el servidor/,
    );
    await userEvent.click(screen.getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByRole("heading", { name: "Mi historia" })).toBeInTheDocument();
    expect(getCurrentUser).toHaveBeenCalledTimes(2);
  });
});

describe("sidebar", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authApi, "getAuthConfig").mockResolvedValue(makeConfig());
  });

  it("collapses and expands, keeping the links reachable by name", async () => {
    vi.spyOn(authApi, "getCurrentUser").mockResolvedValue(makeUser());
    const user = userEvent.setup();

    renderRoute("/");
    const toggle = await screen.findByRole("button", { name: "Plegar menú" });
    expect(toggle).toHaveAttribute("aria-expanded", "true");

    await user.click(toggle);

    const collapsed = screen.getByRole("button", { name: "Desplegar menú" });
    expect(collapsed).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByText("Mi Historia Clínica")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Mi perfil" })).toBeInTheDocument();

    await user.click(screen.getByRole("link", { name: "Mi perfil" }));
    expect(await screen.findByRole("heading", { name: "Mi perfil" })).toBeInTheDocument();
  });

  it("logs out and goes back to the login", async () => {
    vi.spyOn(authApi, "getCurrentUser").mockResolvedValue(makeUser());
    const logout = vi.spyOn(authApi, "logout").mockResolvedValue();

    const { router } = renderRoute("/");
    await userEvent.click(await screen.findByRole("button", { name: "Salir" }));

    expect(await screen.findByRole("heading", { name: "Ingresar" })).toBeInTheDocument();
    expect(logout).toHaveBeenCalledOnce();
    expect(router.state.location.pathname).toBe("/ingresar");
  });
});
