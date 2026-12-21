import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import * as healthApi from "./api";
import { HealthPage } from "./health-page";

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <HealthPage />
    </QueryClientProvider>,
  );
}

describe("HealthPage", () => {
  beforeEach(() => vi.restoreAllMocks());

  it("shows API and database as available", async () => {
    vi.spyOn(healthApi, "getLiveness").mockResolvedValue({ status: "ok" });
    vi.spyOn(healthApi, "getReadiness").mockResolvedValue({ status: "ok", database: "ok" });

    renderPage();

    expect(await screen.findByText("En línea")).toBeInTheDocument();
    expect(await screen.findByText("Conectada")).toBeInTheDocument();
  });

  it("shows the database as unavailable when readiness fails", async () => {
    vi.spyOn(healthApi, "getLiveness").mockResolvedValue({ status: "ok" });
    vi.spyOn(healthApi, "getReadiness").mockResolvedValue({
      status: "unavailable",
      database: "unavailable",
    });

    renderPage();

    expect(await screen.findByText("No disponible")).toBeInTheDocument();
  });

  it("shows the API as down when it does not answer", async () => {
    vi.spyOn(healthApi, "getLiveness").mockRejectedValue(new Error("Network Error"));
    vi.spyOn(healthApi, "getReadiness").mockRejectedValue(new Error("Network Error"));

    renderPage();

    expect(await screen.findByText("Sin respuesta")).toBeInTheDocument();
  });
});
