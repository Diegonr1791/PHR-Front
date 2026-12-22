import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as authApi from "@/features/auth/api";
import { apiError, makeConfig, makeUser, renderRoute } from "@/test/render-routes";

import * as profileApi from "./api";

const TEMP = "temporal-123";
const NEW = "nueva-clave-2026";

async function fillForm(current: string, next: string, repeat = next) {
  const user = userEvent.setup();
  await screen.findByRole("heading", { name: "Elegí una contraseña nueva" });
  if (current) await user.type(screen.getByLabelText("Contraseña temporal"), current);
  if (next) await user.type(screen.getByLabelText("Contraseña nueva"), next);
  if (repeat) await user.type(screen.getByLabelText("Repetir contraseña nueva"), repeat);
  await user.click(screen.getByRole("button", { name: "Guardar y continuar" }));
}

describe("ChangePasswordPage", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authApi, "getCurrentUser").mockResolvedValue(makeUser({ must_change_password: true }));
  });

  it("replaces the temporary password and opens the app", async () => {
    const change = vi.spyOn(profileApi, "changePassword").mockResolvedValue();

    const { router } = renderRoute("/");
    await fillForm(TEMP, NEW);

    expect(await screen.findByRole("heading", { name: "Mi historia" })).toBeInTheDocument();
    expect(change).toHaveBeenCalledWith({ current_password: TEMP, new_password: NEW });
    expect(router.state.location.pathname).toBe("/");
  });

  it("checks the fields before sending", async () => {
    const change = vi.spyOn(profileApi, "changePassword");

    renderRoute("/cambiar-contrasena");
    await fillForm("", "corta1");

    expect(screen.getByLabelText("Contraseña temporal")).toHaveAccessibleDescription(
      "Ingresá tu contraseña temporal.",
    );
    expect(screen.getByLabelText("Contraseña nueva")).toHaveAccessibleDescription(
      "Mínimo 10 caracteres, con al menos una letra y un número.",
    );
    expect(screen.getByLabelText("Contraseña nueva")).toBeInvalid();
    expect(change).not.toHaveBeenCalled();
  });

  it("asks to repeat the same password", async () => {
    const change = vi.spyOn(profileApi, "changePassword");

    renderRoute("/cambiar-contrasena");
    await fillForm(TEMP, NEW, "otra-clave-2026");

    expect(screen.getByLabelText("Repetir contraseña nueva")).toHaveAccessibleDescription(
      "Las contraseñas no coinciden.",
    );
    expect(change).not.toHaveBeenCalled();
  });

  it("shows a wrong temporary password on its field", async () => {
    vi.spyOn(profileApi, "changePassword").mockRejectedValue(apiError(400, "wrong_password"));

    renderRoute("/cambiar-contrasena");
    await fillForm(TEMP, NEW);

    expect(await screen.findByText("La contraseña temporal no es correcta.")).toBeInTheDocument();
    expect(screen.getByLabelText("Contraseña temporal")).toBeInvalid();
  });

  it("shows the password policy when the API rejects the new one", async () => {
    vi.spyOn(profileApi, "changePassword").mockRejectedValue(apiError(422, "weak_password"));

    renderRoute("/cambiar-contrasena");
    await fillForm(TEMP, NEW);

    expect(await screen.findByLabelText("Contraseña nueva")).toBeInvalid();
  });

  it("shows other errors in an alert", async () => {
    vi.spyOn(profileApi, "changePassword").mockRejectedValue(apiError(500, "server_error"));

    renderRoute("/cambiar-contrasena");
    await fillForm(TEMP, NEW);

    expect(await screen.findByRole("alert")).toHaveTextContent("Algo salió mal");
  });

  it("lets the user leave instead", async () => {
    const logout = vi.spyOn(authApi, "logout").mockResolvedValue();
    vi.spyOn(authApi, "getAuthConfig").mockResolvedValue(makeConfig());

    const { router } = renderRoute("/cambiar-contrasena");
    await userEvent.click(await screen.findByRole("button", { name: "Salir" }));

    expect(await screen.findByRole("heading", { name: "Ingresar" })).toBeInTheDocument();
    expect(logout).toHaveBeenCalledOnce();
    expect(router.state.location.pathname).toBe("/ingresar");
  });

  it("is skipped by accounts with nothing pending", async () => {
    vi.spyOn(authApi, "getCurrentUser").mockResolvedValue(makeUser());

    const { router } = renderRoute("/cambiar-contrasena");

    expect(await screen.findByRole("heading", { name: "Mi historia" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/");
  });
});
