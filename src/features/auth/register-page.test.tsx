import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiError, makeConfig, makeUser, renderRoute } from "@/test/render-routes";

import * as authApi from "./api";

async function fillForm({ consent = true } = {}) {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText("Nombre completo"), "Ana Pérez");
  await user.type(screen.getByLabelText("Email"), "ana@ejemplo.com");
  await user.type(screen.getByLabelText("Contraseña"), "clave-segura-123");
  if (consent) {
    await user.click(screen.getByRole("checkbox", { name: /Términos y condiciones/ }));
    await user.click(screen.getByRole("checkbox", { name: /datos de salud/ }));
  }
  return user;
}

describe("RegisterPage", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authApi, "getCurrentUser").mockResolvedValue(null);
    vi.spyOn(authApi, "getAuthConfig").mockResolvedValue(makeConfig());
  });

  it("creates the account with both consents and opens the app", async () => {
    const register = vi.spyOn(authApi, "register").mockResolvedValue(makeUser());

    renderRoute("/registro");
    const user = await fillForm();
    await user.click(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(await screen.findByRole("heading", { name: "Mi historia" })).toBeInTheDocument();
    expect(register).toHaveBeenCalledWith({
      full_name: "Ana Pérez",
      email: "ana@ejemplo.com",
      password: "clave-segura-123",
      accept_terms: true,
      terms_version: "2026-12",
    });
  });

  it("asks for the consents before sending anything", async () => {
    const register = vi.spyOn(authApi, "register");

    renderRoute("/registro");
    const user = await fillForm({ consent: false });
    await user.click(screen.getByRole("checkbox", { name: /Términos y condiciones/ }));
    await user.click(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Necesitamos tu consentimiento para continuar.",
    );
    expect(register).not.toHaveBeenCalled();
  });

  it("marks the empty fields", async () => {
    renderRoute("/registro");
    await userEvent.click(await screen.findByRole("button", { name: "Crear cuenta" }));

    expect(screen.getByLabelText("Nombre completo")).toHaveAccessibleDescription(
      "Ingresá tu nombre.",
    );
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
  });

  it("shows a taken email next to the field, with a link to log in", async () => {
    vi.spyOn(authApi, "register").mockRejectedValue(apiError(409, "email_taken"));

    renderRoute("/registro");
    const user = await fillForm();
    await user.click(screen.getByRole("button", { name: "Crear cuenta" }));

    const email = screen.getByLabelText("Email");
    expect(await screen.findByText(/Ese email ya tiene una cuenta/)).toBeInTheDocument();
    expect(email).toHaveAttribute("aria-invalid", "true");
    expect(screen.getAllByRole("link", { name: "Ingresar" })[0]).toHaveAttribute(
      "href",
      "/ingresar",
    );
  });

  it("shows a weak password under the field", async () => {
    vi.spyOn(authApi, "register").mockRejectedValue(apiError(422, "weak_password"));

    renderRoute("/registro");
    const user = await fillForm();
    await user.click(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(await screen.findByLabelText("Contraseña")).toHaveAccessibleDescription(
      "Tiene que tener al menos 10 caracteres, una letra y un número.",
    );
  });

  it("maps validation errors to their fields", async () => {
    vi.spyOn(authApi, "register").mockRejectedValue(
      apiError(422, "validation_error", {
        errors: [{ field: "email", type: "string_pattern_mismatch" }],
      }),
    );

    renderRoute("/registro");
    const user = await fillForm();
    await user.click(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(await screen.findByLabelText("Email")).toHaveAccessibleDescription(
      "Ingresá un email válido.",
    );
  });

  it("explains that registration is closed", async () => {
    vi.spyOn(authApi, "getAuthConfig").mockResolvedValue(
      makeConfig({ registration_enabled: false }),
    );

    renderRoute("/registro");

    expect(
      await screen.findByRole("heading", { name: "El registro está cerrado" }),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Email")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir a ingresar" })).toHaveAttribute(
      "href",
      "/ingresar",
    );
  });
});
