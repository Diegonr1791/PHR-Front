import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { apiError, makeConfig, makeUser, renderRoute } from "@/test/render-routes";

import * as authApi from "../api";
import type { GoogleIdentity } from "./google-identity";

// Reemplazo de Google Identity Services: dibuja un botón que entrega un token fijo.
function installFakeGoogle(token = "google-id-token") {
  let onCredential: ((response: { credential?: string }) => void) | undefined;
  const fake: GoogleIdentity = {
    accounts: {
      id: {
        initialize: (options) => {
          onCredential = options.callback;
        },
        renderButton: (parent) => {
          const button = document.createElement("button");
          button.type = "button";
          button.textContent = "Continuar con Google";
          button.onclick = () => onCredential?.({ credential: token });
          parent.replaceChildren(button);
        },
      },
    },
  };
  window.google = fake;
}

describe("Google sign-in", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    installFakeGoogle();
    vi.spyOn(authApi, "getCurrentUser").mockResolvedValue(null);
    vi.spyOn(authApi, "getAuthConfig").mockResolvedValue(
      makeConfig({ google_client_id: "123.apps.googleusercontent.com" }),
    );
  });
  afterEach(() => {
    delete window.google;
  });

  it("logs in an existing account", async () => {
    const googleLogin = vi.spyOn(authApi, "googleLogin").mockResolvedValue(makeUser());

    renderRoute("/ingresar");
    await userEvent.click(await screen.findByRole("button", { name: "Continuar con Google" }));

    expect(await screen.findByRole("heading", { name: "Mi historia" })).toBeInTheDocument();
    expect(googleLogin).toHaveBeenCalledWith({ id_token: "google-id-token" });
  });

  it("asks for consent the first time and retries with the same token", async () => {
    const googleLogin = vi
      .spyOn(authApi, "googleLogin")
      .mockRejectedValueOnce(apiError(428, "consent_required"))
      .mockResolvedValueOnce(makeUser({ auth_provider: "google" }));
    const user = userEvent.setup();

    renderRoute("/ingresar");
    await user.click(await screen.findByRole("button", { name: "Continuar con Google" }));
    expect(await screen.findByText(/primera vez que ingresás con esta cuenta/)).toBeInTheDocument();

    await user.click(screen.getByRole("checkbox", { name: /Términos y condiciones/ }));
    await user.click(screen.getByRole("checkbox", { name: /datos de salud/ }));
    await user.click(screen.getByRole("button", { name: "Aceptar y continuar" }));

    expect(await screen.findByRole("heading", { name: "Mi historia" })).toBeInTheDocument();
    expect(googleLogin).toHaveBeenLastCalledWith({
      id_token: "google-id-token",
      accept_terms: true,
      terms_version: "2026-12",
    });
  });

  it("explains that a new Google account can't be created while registration is closed", async () => {
    vi.spyOn(authApi, "googleLogin").mockRejectedValue(apiError(403, "registration_closed"));

    renderRoute("/ingresar");
    await userEvent.click(await screen.findByRole("button", { name: "Continuar con Google" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "por ahora la app no acepta cuentas nuevas",
    );
  });

  it("shows invalid Google tokens as a friendly error", async () => {
    vi.spyOn(authApi, "googleLogin").mockRejectedValue(apiError(401, "invalid_google_token"));

    renderRoute("/ingresar");
    await userEvent.click(await screen.findByRole("button", { name: "Continuar con Google" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos validar tu cuenta de Google",
    );
  });
});
