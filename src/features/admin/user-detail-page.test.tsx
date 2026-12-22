import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as authApi from "@/features/auth/api";
import { apiError, makeUser, renderRoute } from "@/test/render-routes";

import * as adminApi from "./api";
import type { AdminUserDetail, AuditEntry, Page } from "./types";

const ME = makeUser({ id: "admin-1", full_name: "Diego Rodríguez", role: "admin" });

function detail(overrides: Partial<AdminUserDetail> = {}): AdminUserDetail {
  return {
    id: "user-2",
    full_name: "Carlos Gómez",
    email: "cgomez@ejemplo.com",
    auth_provider: "both",
    role: "user",
    is_active: true,
    created_at: "2026-11-28T12:15:00Z",
    studies_count: 0,
    avatar_url: null,
    has_password: true,
    must_change_password: false,
    consent_accepted_at: "2026-11-28T12:15:00Z",
    terms_version: "2026-12",
    deactivated_at: null,
    deactivated_by: null,
    ...overrides,
  };
}

function audit(items: AuditEntry[] = [], total = items.length): Page<AuditEntry> {
  return { items, total, page: 1, page_size: 20 };
}

const EDIT: AuditEntry = {
  id: "a-1",
  created_at: "2026-12-10T14:40:00Z",
  action: "user.update",
  admin: { id: "admin-1", full_name: "Diego Rodríguez" },
  changes: {
    email: { old: "carlos.gomez@ejemplo.com", new: "cgomez@ejemplo.com" },
    role: { old: "user", new: "admin" },
  },
};

describe("AdminUserDetailPage", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authApi, "getCurrentUser").mockResolvedValue(ME);
    vi.spyOn(adminApi, "getUser").mockResolvedValue(detail());
    vi.spyOn(adminApi, "getUserAudit").mockResolvedValue(audit([EDIT]));
  });

  it("shows the account, its summary and its history", async () => {
    renderRoute("/admin/usuarios/user-2");

    expect(await screen.findByRole("heading", { name: "Carlos Gómez" })).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveValue("cgomez@ejemplo.com");
    expect(screen.getByRole("combobox", { name: "Rol" })).toHaveValue("user");
    expect(screen.getByText("Email y Google")).toBeInTheDocument();
    expect(screen.getByText("Aceptado el 28/11/2026 · versión 2026-12")).toBeInTheDocument();
    expect(adminApi.getUser).toHaveBeenCalledWith("user-2");

    const history = await screen.findByRole("table");
    const editRow = within(history).getByRole("row", { name: /Editó los datos/ });
    expect(editRow).toHaveTextContent("Diego Rodríguez");
    expect(editRow).toHaveTextContent("Email: carlos.gomez@ejemplo.com → cgomez@ejemplo.com");
    expect(editRow).toHaveTextContent("Rol: Usuario → Admin");
    expect(within(history).getByRole("row", { name: /Cuenta creada/ })).toHaveTextContent(
      "Sistema",
    );
  });

  it("goes back to the list with the same filters", async () => {
    vi.spyOn(adminApi, "listUsers").mockResolvedValue({
      items: [],
      total: 0,
      page: 1,
      page_size: 20,
    });
    const user = userEvent.setup();

    const { router } = renderRoute("/admin/usuarios/user-2");
    await screen.findByRole("heading", { name: "Carlos Gómez" });
    await user.click(
      within(screen.getByRole("navigation", { name: "Ruta" })).getByRole("link", {
        name: "Usuarios",
      }),
    );

    expect(router.state.location.pathname).toBe("/admin/usuarios");
  });

  it("saves the account data", async () => {
    const update = vi
      .spyOn(adminApi, "updateUser")
      .mockResolvedValue(detail({ full_name: "Carlos A. Gómez", role: "admin" }));
    const user = userEvent.setup();

    renderRoute("/admin/usuarios/user-2");
    const name = await screen.findByLabelText("Nombre completo");
    await user.clear(name);
    await user.type(name, "Carlos A. Gómez");
    await user.selectOptions(screen.getByRole("combobox", { name: "Rol" }), "admin");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByRole("status")).toHaveTextContent("Guardamos los cambios.");
    expect(update).toHaveBeenCalledWith("user-2", {
      full_name: "Carlos A. Gómez",
      email: "cgomez@ejemplo.com",
      role: "admin",
    });
    expect(await screen.findByRole("heading", { name: "Carlos A. Gómez" })).toBeInTheDocument();
  });

  it("shows a taken email on its field", async () => {
    vi.spyOn(adminApi, "updateUser").mockRejectedValue(apiError(409, "email_taken"));
    const user = userEvent.setup();

    renderRoute("/admin/usuarios/user-2");
    await user.click(await screen.findByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByLabelText("Email")).toHaveAccessibleDescription(
      "Ese email ya tiene una cuenta.",
    );
  });

  it("checks the fields before saving", async () => {
    const update = vi.spyOn(adminApi, "updateUser");
    const user = userEvent.setup();

    renderRoute("/admin/usuarios/user-2");
    await user.clear(await screen.findByLabelText("Nombre completo"));
    await user.clear(screen.getByLabelText("Email"));
    await user.type(screen.getByLabelText("Email"), "sin-arroba");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(screen.getByLabelText("Nombre completo")).toBeInvalid();
    expect(screen.getByLabelText("Email")).toHaveAccessibleDescription("Ingresá un email válido.");
    expect(update).not.toHaveBeenCalled();
  });

  it("deactivates and reactivates the account", async () => {
    const deactivated = detail({
      is_active: false,
      deactivated_at: "2026-12-21T15:00:00Z",
      deactivated_by: { id: "admin-1", full_name: "Diego Rodríguez" },
    });
    const deactivate = vi.spyOn(adminApi, "deactivateUser").mockResolvedValue(deactivated);
    const reactivate = vi.spyOn(adminApi, "reactivateUser").mockResolvedValue(detail());
    const user = userEvent.setup();

    renderRoute("/admin/usuarios/user-2");
    await user.click(await screen.findByRole("button", { name: "Desactivar" }));

    expect(
      await screen.findByText(/Cuenta desactivada el 21\/12\/2026 por Diego Rodríguez/),
    ).toBeInTheDocument();
    expect(deactivate).toHaveBeenCalledWith("user-2");

    await user.click(screen.getByRole("button", { name: "Reactivar" }));

    expect(await screen.findByRole("button", { name: "Desactivar" })).toBeInTheDocument();
    expect(screen.queryByText(/Cuenta desactivada/)).not.toBeInTheDocument();
    expect(reactivate).toHaveBeenCalledWith("user-2");
  });

  it("explains a rejected action", async () => {
    vi.spyOn(adminApi, "deactivateUser").mockRejectedValue(apiError(409, "last_admin"));
    const user = userEvent.setup();

    renderRoute("/admin/usuarios/user-2");
    await user.click(await screen.findByRole("button", { name: "Desactivar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Tiene que quedar al menos un administrador activo.",
    );
  });

  it("shows the temporary password once, after confirming", async () => {
    const generate = vi.spyOn(adminApi, "setTemporaryPassword").mockResolvedValue("Kp7mQx2RtN9wAz");
    const user = userEvent.setup();

    renderRoute("/admin/usuarios/user-2");
    await user.click(await screen.findByRole("button", { name: "Asignar contraseña temporal" }));
    expect(generate).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Generar contraseña" }));

    const panel = await screen.findByRole("region", { name: "Contraseña temporal" });
    expect(within(panel).getByText("Kp7mQx2RtN9wAz")).toBeInTheDocument();
    expect(screen.getByText("Sí, todavía no la cambió")).toBeInTheDocument();

    await user.click(within(panel).getByRole("button", { name: "Copiar" }));
    // userEvent reemplaza el portapapeles del navegador por uno de prueba.
    expect(await navigator.clipboard.readText()).toBe("Kp7mQx2RtN9wAz");
    expect(within(panel).getByRole("button", { name: "Copiada" })).toBeInTheDocument();

    await user.click(within(panel).getByRole("button", { name: "Listo" }));
    expect(screen.queryByText("Kp7mQx2RtN9wAz")).not.toBeInTheDocument();
  });

  it("lets the admin cancel the temporary password", async () => {
    const generate = vi.spyOn(adminApi, "setTemporaryPassword");
    const user = userEvent.setup();

    renderRoute("/admin/usuarios/user-2");
    await user.click(await screen.findByRole("button", { name: "Asignar contraseña temporal" }));
    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(screen.queryByRole("region", { name: /contraseña temporal/i })).not.toBeInTheDocument();
    expect(generate).not.toHaveBeenCalled();
  });

  it("does not offer a temporary password to Google-only accounts", async () => {
    vi.spyOn(adminApi, "getUser").mockResolvedValue(
      detail({ auth_provider: "google", has_password: false }),
    );

    renderRoute("/admin/usuarios/user-2");

    expect(
      await screen.findByRole("button", { name: "Asignar contraseña temporal" }),
    ).toBeDisabled();
    expect(screen.getByText("Entra solo con Google: no tiene contraseña.")).toBeInTheDocument();
  });

  it("locks the admin's own role, deactivation and password", async () => {
    const update = vi
      .spyOn(adminApi, "updateUser")
      .mockResolvedValue(detail({ id: "admin-1", full_name: "Diego R.", role: "admin" }));
    vi.spyOn(adminApi, "getUser").mockResolvedValue(
      detail({ id: "admin-1", full_name: "Diego Rodríguez", role: "admin" }),
    );
    const user = userEvent.setup();

    renderRoute("/admin/usuarios/admin-1");

    expect(await screen.findByRole("button", { name: "Desactivar" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Asignar contraseña temporal" })).toBeDisabled();
    expect(screen.getByRole("combobox", { name: "Rol" })).toBeDisabled();
    expect(screen.getByRole("combobox", { name: "Rol" })).toHaveAccessibleDescription(
      "No podés cambiar tu propio rol.",
    );

    const name = screen.getByLabelText("Nombre completo");
    await user.clear(name);
    await user.type(name, "Diego R.");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() =>
      expect(update).toHaveBeenCalledWith("admin-1", {
        full_name: "Diego R.",
        email: "cgomez@ejemplo.com",
      }),
    );
  });

  it("says when the account does not exist", async () => {
    vi.spyOn(adminApi, "getUser").mockRejectedValue(apiError(404, "user_not_found"));

    renderRoute("/admin/usuarios/no-existe");

    expect(await screen.findByText(/No encontramos ese usuario/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Reintentar" })).not.toBeInTheDocument();
  });

  it("opens from the users table", async () => {
    vi.spyOn(adminApi, "listUsers").mockResolvedValue({
      items: [detail()],
      total: 1,
      page: 1,
      page_size: 20,
    });
    const user = userEvent.setup();

    const { router } = renderRoute("/admin/usuarios?estado=activos");
    await user.click(await screen.findByRole("link", { name: "Carlos Gómez" }));

    expect(await screen.findByRole("heading", { name: "Carlos Gómez" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/admin/usuarios/user-2");
    await user.click(
      within(screen.getByRole("navigation", { name: "Ruta" })).getByRole("link", {
        name: "Usuarios",
      }),
    );
    expect(router.state.location.search).toBe("?estado=activos");
  });
});
