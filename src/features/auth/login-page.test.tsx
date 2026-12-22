import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiError, makeConfig, makeUser, renderRoute } from "@/test/render-routes";

import * as authApi from "./api";

async function fillAndSubmit(email = "ana@ejemplo.com", password = "clave-segura-123") {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText("Email"), email);
  await user.type(screen.getByLabelText("Contraseña"), password);
  await user.click(screen.getByRole("button", { name: "Ingresar" }));
}

describe("LoginPage", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authApi, "getCurrentUser").mockResolvedValue(null);
    vi.spyOn(authApi, "getAuthConfig").mockResolvedValue(makeConfig());
  });

  it("logs in with email and password and opens the app", async () => {
    const login = vi.spyOn(authApi, "login").mockResolvedValue(makeUser());

    const { router } = renderRoute("/ingresar");
    await fillAndSubmit();

    expect(await screen.findByRole("heading", { name: "Mi historia" })).toBeInTheDocument();
    expect(login).toHaveBeenCalledWith({ email: "ana@ejemplo.com", password: "clave-segura-123" });
    expect(router.state.location.pathname).toBe("/");
  });

  it("goes back to the page the user wanted to open", async () => {
    vi.spyOn(authApi, "login").mockResolvedValue(makeUser());

    const { router } = renderRoute("/perfil");
    await fillAndSubmit();

    expect(await screen.findByRole("heading", { name: "Mi perfil" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/perfil");
  });

  it("shows wrong credentials without saying which field failed", async () => {
    vi.spyOn(authApi, "login").mockRejectedValue(apiError(401, "invalid_credentials"));

    renderRoute("/ingresar");
    await fillAndSubmit();

    expect(await screen.findByRole("alert")).toHaveTextContent("Email o contraseña incorrectos.");
  });

  it.each([
    ["use_google_login", 401, "Esta cuenta usa Google para ingresar"],
    ["account_disabled", 403, "Tu cuenta está desactivada"],
    ["too_many_attempts", 429, "Hiciste muchos intentos seguidos"],
  ])("explains %s in plain words", async (code, status, text) => {
    vi.spyOn(authApi, "login").mockRejectedValue(apiError(status, code));

    renderRoute("/ingresar");
    await fillAndSubmit();

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(text);
    expect(alert).not.toHaveTextContent(code);
  });

  it("hides the Google option when there is no client ID", async () => {
    renderRoute("/ingresar");

    expect(await screen.findByText("Con tu email y tu contraseña.")).toBeInTheDocument();
    expect(screen.queryByText("o con email")).not.toBeInTheDocument();
  });

  it("sends logged-in users straight to the app", async () => {
    vi.spyOn(authApi, "getCurrentUser").mockResolvedValue(makeUser());

    const { router } = renderRoute("/ingresar");

    expect(await screen.findByRole("heading", { name: "Mi historia" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/");
  });

  it("links to the registration", async () => {
    renderRoute("/ingresar");

    expect(await screen.findByRole("link", { name: "Crear una cuenta" })).toHaveAttribute(
      "href",
      "/registro",
    );
  });
});
