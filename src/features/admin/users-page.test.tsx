import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as authApi from "@/features/auth/api";
import { apiError, makeUser, renderRoute } from "@/test/render-routes";

import * as adminApi from "./api";
import type { AdminUserDetail, AdminUserRow, Page } from "./types";

const ME = makeUser({ id: "admin-1", full_name: "Diego Rodríguez", role: "admin" });

function row(overrides: Partial<AdminUserRow> = {}): AdminUserRow {
  return {
    id: "user-1",
    full_name: "Ana Pérez",
    email: "ana@ejemplo.com",
    auth_provider: "local",
    role: "user",
    is_active: true,
    created_at: "2026-12-02T15:00:00Z",
    studies_count: 0,
    ...overrides,
  };
}

function page(items: AdminUserRow[], overrides: Partial<Page<AdminUserRow>> = {}) {
  return { items, total: items.length, page: 1, page_size: 20, ...overrides };
}

function detail(base: AdminUserRow, overrides: Partial<AdminUserDetail> = {}): AdminUserDetail {
  return {
    ...base,
    avatar_url: null,
    has_password: true,
    must_change_password: false,
    consent_accepted_at: null,
    terms_version: null,
    deactivated_at: null,
    deactivated_by: null,
    ...overrides,
  };
}

const SELF_ROW = row({
  id: "admin-1",
  full_name: "Diego Rodríguez",
  email: "diego@ejemplo.com",
  auth_provider: "google",
  role: "admin",
});
const ANA = row();
const CARLOS = row({ id: "user-2", full_name: "Carlos Gómez", auth_provider: "both" });

describe("AdminUsersPage", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authApi, "getCurrentUser").mockResolvedValue(ME);
  });

  it("lists the accounts", async () => {
    const list = vi.spyOn(adminApi, "listUsers").mockResolvedValue(page([SELF_ROW, ANA, CARLOS]));

    renderRoute("/admin/usuarios");

    const table = await screen.findByRole("table");
    const anaRow = within(table).getByRole("row", { name: /Ana Pérez/ });
    expect(within(anaRow).getByText("ana@ejemplo.com")).toBeInTheDocument();
    expect(within(anaRow).getByText("Email")).toBeInTheDocument();
    expect(within(anaRow).getByText("Usuario")).toBeInTheDocument();
    expect(within(anaRow).getByText("02/12/2026")).toBeInTheDocument();
    expect(within(anaRow).getByRole("switch")).toBeChecked();
    expect(within(anaRow).getByText("Activa")).toBeInTheDocument();
    expect(within(table).getByRole("row", { name: /Carlos Gómez/ })).toHaveTextContent("Ambos");
    expect(screen.getByText(/3 cuentas en total/)).toBeInTheDocument();
    expect(screen.getByText("Mostrando 1 a 3 de 3")).toBeInTheDocument();
    expect(screen.queryByRole("columnheader", { name: "Estudios" })).not.toBeInTheDocument();
    expect(list).toHaveBeenCalledWith({ q: "", role: null, status: null, page: 1 });
  });

  it("does not let admins deactivate themselves", async () => {
    vi.spyOn(adminApi, "listUsers").mockResolvedValue(page([SELF_ROW, ANA]));

    renderRoute("/admin/usuarios");

    const selfRow = await screen.findByRole("row", { name: /Diego Rodríguez/ });
    const toggle = within(selfRow).getByRole("switch");
    expect(toggle).toBeDisabled();
    expect(toggle).toHaveAccessibleDescription("No podés desactivar tu propia cuenta.");
    expect(selfRow).toHaveTextContent("(vos)");
  });

  it("deactivates and reactivates an account with the switch", async () => {
    vi.spyOn(adminApi, "listUsers").mockResolvedValue(page([ANA]));
    const deactivate = vi
      .spyOn(adminApi, "deactivateUser")
      .mockResolvedValue(detail(ANA, { is_active: false }));
    const user = userEvent.setup();

    renderRoute("/admin/usuarios");
    const toggle = await screen.findByRole("switch", { name: "Cuenta activa: Ana Pérez" });
    vi.spyOn(adminApi, "listUsers").mockResolvedValue(page([{ ...ANA, is_active: false }]));
    await user.click(toggle);

    await waitFor(() => expect(toggle).not.toBeChecked());
    expect(screen.getByText("Inactiva")).toBeInTheDocument();
    expect(deactivate).toHaveBeenCalledWith("user-1");

    const reactivate = vi.spyOn(adminApi, "reactivateUser").mockResolvedValue(detail(ANA));
    vi.spyOn(adminApi, "listUsers").mockResolvedValue(page([ANA]));
    await user.click(toggle);

    await waitFor(() => expect(toggle).toBeChecked());
    expect(reactivate).toHaveBeenCalledWith("user-1");
  });

  it("explains why an account could not be deactivated", async () => {
    vi.spyOn(adminApi, "listUsers").mockResolvedValue(page([ANA]));
    vi.spyOn(adminApi, "deactivateUser").mockRejectedValue(apiError(409, "last_admin"));
    const user = userEvent.setup();

    renderRoute("/admin/usuarios");
    await user.click(await screen.findByRole("switch", { name: "Cuenta activa: Ana Pérez" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Tiene que quedar al menos un administrador activo.",
    );
    expect(screen.getByRole("switch", { name: "Cuenta activa: Ana Pérez" })).toBeChecked();
  });

  it("searches and filters through the URL", async () => {
    const list = vi.spyOn(adminApi, "listUsers").mockResolvedValue(page([ANA]));
    const user = userEvent.setup();

    const { router } = renderRoute("/admin/usuarios");
    await screen.findByRole("table");
    await user.type(screen.getByRole("searchbox", { name: "Buscar" }), "ana");
    await user.selectOptions(screen.getByRole("combobox", { name: "Rol" }), "user");
    await user.selectOptions(screen.getByRole("combobox", { name: "Estado" }), "inactive");

    await waitFor(() =>
      expect(list).toHaveBeenLastCalledWith({
        q: "ana",
        role: "user",
        status: "inactive",
        page: 1,
      }),
    );
    expect(router.state.location.search).toBe("?q=ana&rol=usuario&estado=inactivos");
    expect(screen.getByText(/1 cuenta con estos filtros/)).toBeInTheDocument();
  });

  it("reads the filters from the URL", async () => {
    const list = vi.spyOn(adminApi, "listUsers").mockResolvedValue(page([ANA]));

    renderRoute("/admin/usuarios?q=ana&rol=admin&estado=activos&pagina=2");

    await screen.findByRole("table");
    expect(list).toHaveBeenCalledWith({ q: "ana", role: "admin", status: "active", page: 2 });
    expect(screen.getByRole("searchbox", { name: "Buscar" })).toHaveValue("ana");
    expect(screen.getByRole("combobox", { name: "Rol" })).toHaveValue("admin");
  });

  it("moves between pages", async () => {
    const many = Array.from({ length: 20 }, (_, index) =>
      row({ id: `u-${index}`, full_name: `Persona ${index}` }),
    );
    const list = vi.spyOn(adminApi, "listUsers").mockResolvedValue(page(many, { total: 45 }));
    const user = userEvent.setup();

    renderRoute("/admin/usuarios");
    await screen.findByText("Mostrando 1 a 20 de 45");
    expect(screen.getByRole("button", { name: "Anterior" })).toBeDisabled();

    list.mockResolvedValue(page(many.slice(0, 5), { total: 45, page: 3 }));
    await user.click(screen.getByRole("button", { name: "Siguiente" }));

    await waitFor(() =>
      expect(list).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 })),
    );
    expect(await screen.findByText("Mostrando 41 a 45 de 45")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Siguiente" })).toBeDisabled();
  });

  it("shows an empty state with a way to clear the filters", async () => {
    const list = vi.spyOn(adminApi, "listUsers").mockResolvedValue(page([]));
    const user = userEvent.setup();

    const { router } = renderRoute("/admin/usuarios?estado=inactivos");
    expect(await screen.findByText("No hay cuentas con estos filtros")).toBeInTheDocument();

    list.mockResolvedValue(page([ANA]));
    await user.click(screen.getByRole("button", { name: "Limpiar filtros" }));

    expect(await screen.findByRole("table")).toBeInTheDocument();
    expect(router.state.location.search).toBe("");
  });

  it("shows an error with a retry", async () => {
    const list = vi.spyOn(adminApi, "listUsers").mockRejectedValue(apiError(500, "server_error"));
    const user = userEvent.setup();

    renderRoute("/admin/usuarios");
    expect(await screen.findByText(/Algo salió mal/)).toBeInTheDocument();

    list.mockResolvedValue(page([ANA]));
    await user.click(screen.getByRole("button", { name: "Reintentar" }));

    expect(await screen.findByRole("table")).toBeInTheDocument();
  });
});
