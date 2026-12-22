import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { makeConfig, makeUser, renderRoute } from "@/test/render-routes";

import * as authApi from "./api";

describe("ConsentPage", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(authApi, "getCurrentUser").mockResolvedValue(makeUser({ consent_required: true }));
    vi.spyOn(authApi, "getAuthConfig").mockResolvedValue(makeConfig());
  });

  it("accepts the current terms and opens the app", async () => {
    const accept = vi.spyOn(authApi, "acceptConsent").mockResolvedValue(makeUser());
    const user = userEvent.setup();

    const { router } = renderRoute("/");
    await user.click(await screen.findByRole("checkbox", { name: /Términos y condiciones/ }));
    await user.click(screen.getByRole("checkbox", { name: /datos de salud/ }));
    await user.click(screen.getByRole("button", { name: "Aceptar y continuar" }));

    expect(await screen.findByRole("heading", { name: "Mi historia" })).toBeInTheDocument();
    expect(accept).toHaveBeenCalledWith("2026-12");
    expect(router.state.location.pathname).toBe("/");
  });

  it("needs both consents", async () => {
    const accept = vi.spyOn(authApi, "acceptConsent");
    const user = userEvent.setup();

    renderRoute("/consentimiento");
    await user.click(await screen.findByRole("checkbox", { name: /datos de salud/ }));
    await user.click(screen.getByRole("button", { name: "Aceptar y continuar" }));

    expect(screen.getByRole("alert")).toHaveTextContent("Necesitamos tu consentimiento");
    expect(accept).not.toHaveBeenCalled();
  });

  it("lets the user leave instead", async () => {
    const logout = vi.spyOn(authApi, "logout").mockResolvedValue();

    const { router } = renderRoute("/consentimiento");
    await userEvent.click(await screen.findByRole("button", { name: "Salir" }));

    expect(await screen.findByRole("heading", { name: "Ingresar" })).toBeInTheDocument();
    expect(logout).toHaveBeenCalledOnce();
    expect(router.state.location.pathname).toBe("/ingresar");
  });

  it("is skipped by accounts with nothing pending", async () => {
    vi.spyOn(authApi, "getCurrentUser").mockResolvedValue(makeUser());

    const { router } = renderRoute("/consentimiento");

    expect(await screen.findByRole("heading", { name: "Mi historia" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/");
  });
});
