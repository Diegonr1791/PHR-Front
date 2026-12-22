import { AxiosError, AxiosHeaders } from "axios";
import { describe, expect, it } from "vitest";

import { errorMessage, getApiError, getErrorMessage } from "./api-error";

function httpError(status: number, data: unknown) {
  const config = { headers: new AxiosHeaders() };
  return new AxiosError("Request failed", "ERR_BAD_REQUEST", config, null, {
    status,
    statusText: "",
    data,
    headers: {},
    config,
  });
}

describe("api errors", () => {
  it("reads the contract code and status", () => {
    const error = httpError(401, { code: "invalid_credentials", message: "x" });

    expect(getApiError(error)).toEqual({ code: "invalid_credentials", status: 401 });
    expect(getErrorMessage(error)).toBe("Email o contraseña incorrectos.");
  });

  it("treats a missing response as a network error", () => {
    const error = new AxiosError("Network Error", "ERR_NETWORK");

    expect(getApiError(error).code).toBe("network_error");
    expect(getErrorMessage(error)).toMatch(/No pudimos conectarnos con el servidor/);
  });

  it("never shows an unknown code or a technical message", () => {
    expect(errorMessage("something_new")).toBe("Algo salió mal. Probá de nuevo en unos minutos.");
    expect(getErrorMessage(httpError(500, "<html>Internal Server Error</html>"))).toBe(
      "Algo salió mal. Probá de nuevo en unos minutos.",
    );
    expect(getErrorMessage(new Error("TypeError: x is undefined"))).not.toMatch(/TypeError/);
  });
});
