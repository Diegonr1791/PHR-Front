import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as authApi from "@/features/auth/api";
import { apiError, makeUser, renderRoute } from "@/test/render-routes";

import * as profileApi from "./api";

function section(name: string) {
  return screen.getByRole("heading", { name }).closest("section") as HTMLElement;
}

describe("ProfilePage", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authApi, "getCurrentUser").mockResolvedValue(makeUser());
  });

  it("shows the account data", async () => {
    renderRoute("/perfil");

    expect(await screen.findByLabelText("Nombre completo")).toHaveValue("Ana Pérez");
    expect(screen.getByLabelText("URL de la foto")).toHaveValue("");
    expect(screen.getByText("ana@ejemplo.com")).toBeInTheDocument();
    expect(screen.getByText("Solo un administrador puede cambiar el email.")).toBeInTheDocument();
    expect(screen.getByText("Email y contraseña")).toBeInTheDocument();
    expect(screen.queryByText("Google")).not.toBeInTheDocument();
  });

  it("saves the name and photo and updates the sidebar", async () => {
    const updated = makeUser({
      full_name: "Ana María Pérez",
      avatar_url: "https://fotos.ejemplo.com/ana.jpg",
    });
    const update = vi.spyOn(profileApi, "updateProfile").mockResolvedValue(updated);
    const user = userEvent.setup();

    renderRoute("/perfil");
    const name = await screen.findByLabelText("Nombre completo");
    await user.clear(name);
    await user.type(name, "  Ana María Pérez ");
    await user.type(screen.getByLabelText("URL de la foto"), "https://fotos.ejemplo.com/ana.jpg");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByRole("status")).toHaveTextContent("Guardamos tus cambios.");
    expect(update).toHaveBeenCalledWith({
      full_name: "Ana María Pérez",
      avatar_url: "https://fotos.ejemplo.com/ana.jpg",
    });
    const sidebar = screen.getByRole("complementary");
    expect(within(sidebar).getByText("Ana María Pérez")).toBeInTheDocument();

    await user.type(name, "!");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("removes the photo when the field is left empty", async () => {
    vi.spyOn(authApi, "getCurrentUser").mockResolvedValue(
      makeUser({ avatar_url: "https://fotos.ejemplo.com/ana.jpg" }),
    );
    const update = vi.spyOn(profileApi, "updateProfile").mockResolvedValue(makeUser());
    const user = userEvent.setup();

    renderRoute("/perfil");
    await user.clear(await screen.findByLabelText("URL de la foto"));
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(update).toHaveBeenCalledWith({ full_name: "Ana Pérez", avatar_url: null });
  });

  it("checks the name and photo before sending", async () => {
    const update = vi.spyOn(profileApi, "updateProfile");
    const user = userEvent.setup();

    renderRoute("/perfil");
    await user.clear(await screen.findByLabelText("Nombre completo"));
    await user.type(screen.getByLabelText("URL de la foto"), "http://fotos.ejemplo.com/ana.jpg");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(screen.getByLabelText("Nombre completo")).toHaveAccessibleDescription(
      "Ingresá tu nombre.",
    );
    expect(screen.getByLabelText("URL de la foto")).toHaveAccessibleDescription(
      "Usá una dirección que empiece con https://.",
    );
    expect(update).not.toHaveBeenCalled();
  });

  it("shows the fields the API rejects", async () => {
    vi.spyOn(profileApi, "updateProfile").mockRejectedValue(
      apiError(422, "validation_error", {
        errors: [{ field: "avatar_url", type: "string_too_long" }],
      }),
    );
    const user = userEvent.setup();

    renderRoute("/perfil");
    await user.click(await screen.findByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByLabelText("URL de la foto")).toBeInvalid();
  });

  it("shows other errors in an alert", async () => {
    vi.spyOn(profileApi, "updateProfile").mockRejectedValue(apiError(500, "server_error"));
    const user = userEvent.setup();

    renderRoute("/perfil");
    await user.click(await screen.findByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Algo salió mal");
  });

  it("changes the password and clears the form", async () => {
    const change = vi.spyOn(profileApi, "changePassword").mockResolvedValue();
    const user = userEvent.setup();

    renderRoute("/perfil");
    await screen.findByRole("heading", { name: "Contraseña" });
    const form = within(section("Contraseña"));
    await user.type(form.getByLabelText("Contraseña actual"), "vieja-clave-1");
    await user.type(form.getByLabelText("Contraseña nueva"), "nueva-clave-2026");
    await user.type(form.getByLabelText("Repetir contraseña nueva"), "nueva-clave-2026");
    await user.click(form.getByRole("button", { name: "Cambiar contraseña" }));

    expect(await form.findByRole("status")).toHaveTextContent(
      "Cambiamos tu contraseña y cerramos tus otras sesiones.",
    );
    expect(change).toHaveBeenCalledWith({
      current_password: "vieja-clave-1",
      new_password: "nueva-clave-2026",
    });
    expect(form.getByLabelText("Contraseña actual")).toHaveValue("");
  });

  it("shows a wrong current password on its field", async () => {
    vi.spyOn(profileApi, "changePassword").mockRejectedValue(apiError(400, "wrong_password"));
    const user = userEvent.setup();

    renderRoute("/perfil");
    await screen.findByRole("heading", { name: "Contraseña" });
    const form = within(section("Contraseña"));
    await user.type(form.getByLabelText("Contraseña actual"), "otra-clave-1");
    await user.type(form.getByLabelText("Contraseña nueva"), "nueva-clave-2026");
    await user.type(form.getByLabelText("Repetir contraseña nueva"), "nueva-clave-2026");
    await user.click(form.getByRole("button", { name: "Cambiar contraseña" }));

    expect(await form.findByText("La contraseña actual no es correcta.")).toBeInTheDocument();
  });

  it("explains when the account has no password", async () => {
    vi.spyOn(profileApi, "changePassword").mockRejectedValue(apiError(400, "no_local_password"));
    const user = userEvent.setup();

    renderRoute("/perfil");
    await screen.findByRole("heading", { name: "Contraseña" });
    const form = within(section("Contraseña"));
    await user.type(form.getByLabelText("Contraseña actual"), "vieja-clave-1");
    await user.type(form.getByLabelText("Contraseña nueva"), "nueva-clave-2026");
    await user.type(form.getByLabelText("Repetir contraseña nueva"), "nueva-clave-2026");
    await user.click(form.getByRole("button", { name: "Cambiar contraseña" }));

    expect(await form.findByRole("alert")).toHaveTextContent("ingresás con Google");
  });

  it("hides the password section for Google-only accounts", async () => {
    vi.spyOn(authApi, "getCurrentUser").mockResolvedValue(
      makeUser({ auth_provider: "google", has_password: false }),
    );

    renderRoute("/perfil");

    expect(await screen.findByText("Google")).toBeInTheDocument();
    expect(screen.queryByText("Email y contraseña")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Contraseña" })).not.toBeInTheDocument();
  });
});
