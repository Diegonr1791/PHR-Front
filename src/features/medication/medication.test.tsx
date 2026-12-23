import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import * as authApi from "@/features/auth/api";
import * as studiesApi from "@/features/studies/api";
import { today } from "@/lib/today";
import { apiError, makeUser, renderRoute } from "@/test/render-routes";

import * as api from "./api";
import type { MedicationCell, MedicationOverview, VisitDetail } from "./types";
import { medicationKey } from "./visit-form";

const TAB = "/?ver=medicacion";
const NEW = "/medicacion/nueva";

const cell = (
  dose: string | null,
  change: MedicationCell["change"] = null,
  instructions: string | null = null,
): MedicationCell => ({ dose, change, instructions });

const OVERVIEW: MedicationOverview = {
  current: [
    {
      name: "Losartán",
      dose: "100 mg",
      instructions: "1 comprimido a la mañana",
      since: "2026-09-15",
    },
    { name: "Metformina", dose: "850 mg", instructions: null, since: "2026-06-02" },
    { name: "Vitamina D", dose: "1000 UI", instructions: null, since: "2026-09-15" },
  ],
  visits: [
    { id: "visita-1", visit_date: "2026-06-02", doctor: null },
    { id: "visita-2", visit_date: "2026-09-15", doctor: "Dra. Ruiz" },
  ],
  history: [
    {
      name: "Losartán",
      cells: [cell("50 mg", "started"), cell("100 mg", "increased", "1 comprimido a la mañana")],
    },
    { name: "Metformina", cells: [cell("850 mg", "started"), cell("850 mg")] },
    { name: "Omeprazol", cells: [cell("20 mg", "started"), cell(null, "stopped")] },
    { name: "Vitamina D", cells: [null, cell("1000 UI", "started")] },
  ],
};
const EMPTY: MedicationOverview = { current: [], visits: [], history: [] };

const VISIT: VisitDetail = {
  id: "visita-2",
  visit_date: "2026-09-15",
  doctor: "Dra. Ruiz",
  notes: "Control en un mes",
  revision: 3,
  medications: [
    { name: "Losartán", dose: "100 mg", instructions: "1 comprimido a la mañana" },
    { name: "Metformina", dose: "850 mg", instructions: null },
  ],
};

beforeEach(() => {
  // jsdom puede no traer el diálogo modal.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.open = true;
  };
  vi.spyOn(authApi, "getCurrentUser").mockResolvedValue(makeUser());
  vi.spyOn(studiesApi, "listStudies").mockResolvedValue({
    items: [],
    total: 0,
    page: 1,
    page_size: 100,
  });
  vi.spyOn(api, "getMedication").mockResolvedValue(OVERVIEW);
  vi.spyOn(api, "getVisit").mockResolvedValue(VISIT);
  vi.spyOn(api, "createVisit").mockResolvedValue(VISIT);
  vi.spyOn(api, "updateVisit").mockResolvedValue(VISIT);
  vi.spyOn(api, "archiveVisit").mockResolvedValue();
  vi.spyOn(api, "restoreVisit").mockResolvedValue();
});
afterEach(() => vi.restoreAllMocks());

const button = (name: string | RegExp) => screen.getByRole("button", { name });
/** Los botones de un medicamento que ya se tomaba. */
const decide = (name: string, decision: string) =>
  userEvent.click(
    within(screen.getByRole("group", { name })).getByRole("button", { name: decision }),
  );
const setDate = async (date: string) => {
  const input = screen.getByLabelText("Fecha de la visita");
  await userEvent.clear(input);
  await userEvent.type(input, date);
};

describe("Pestaña Medicación", () => {
  it("se llega desde Mi historia, aunque no haya estudios", async () => {
    const { router } = renderRoute("/");
    await userEvent.click(await screen.findByRole("button", { name: "Medicación" }));
    expect(await screen.findByRole("heading", { name: "Medicación actual" })).toBeVisible();
    expect(router.state.location.search).toBe("?ver=medicacion");
    await userEvent.click(button("Estudios"));
    expect(await screen.findByText("Todavía no hay estudios cargados")).toBeVisible();
  });

  it("muestra lo que se toma hoy y desde cuándo", async () => {
    renderRoute(TAB);
    const table = await screen.findByRole("table", { name: "Medicación actual" });
    expect(
      screen.getByText("3 medicamentos en uso. La última visita es del 15/09/2026."),
    ).toBeVisible();
    expect(screen.getByText("Según la visita del 15/09/2026 con Dra. Ruiz.")).toBeVisible();
    expect(
      within(table).getByRole("row", {
        name: "Losartán 100 mg 1 comprimido a la mañana 15/09/2026",
      }),
    ).toBeVisible();
  });

  it("muestra qué cambió en cada visita, con palabras", async () => {
    renderRoute(TAB);
    const table = await screen.findByRole("table", { name: "Cambios en cada visita" });
    const row = (name: RegExp) => within(table).getByRole("row", { name });
    expect(row(/^Losartán/)).toHaveTextContent("Losartán50 mgEmpieza100 mgSube");
    expect(row(/^Metformina/)).toHaveTextContent("Metformina850 mgEmpieza850 mg");
    expect(row(/^Omeprazol/)).toHaveTextContent("Omeprazol20 mgEmpiezaSe suspende");
    expect(row(/^Vitamina D/)).toHaveTextContent("Vitamina DNo se tomaba1000 UIEmpieza");
    expect(within(table).getByRole("link", { name: "15/09/2026" })).toHaveAttribute(
      "href",
      "/medicacion/visita-2",
    );
  });

  it("si se suspendió todo, lo dice", async () => {
    vi.mocked(api.getMedication).mockResolvedValue({ ...OVERVIEW, current: [] });
    renderRoute(TAB);
    expect(await screen.findByText("Hoy no tomás ningún medicamento.")).toBeVisible();
  });

  it("sin visitas, invita a cargar la primera", async () => {
    vi.mocked(api.getMedication).mockResolvedValue(EMPTY);
    renderRoute(TAB);
    expect(await screen.findByRole("link", { name: "Cargar mi primera visita" })).toHaveAttribute(
      "href",
      NEW,
    );
    expect(screen.queryByRole("link", { name: "Cargar visita" })).not.toBeInTheDocument();
  });

  it("si falla, permite reintentar", async () => {
    vi.mocked(api.getMedication).mockRejectedValueOnce(apiError(500, "internal_error"));
    renderRoute(TAB);
    await userEvent.click(await screen.findByRole("button", { name: "Reintentar" }));
    expect(await screen.findByRole("heading", { name: "Medicación actual" })).toBeVisible();
  });
});

describe("Cargar una visita", () => {
  it("parte de lo que se toma y guarda la lista completa", async () => {
    const { router } = renderRoute(NEW);
    expect(await screen.findByText("En esta visita: 3 siguen igual.")).toBeVisible();
    await userEvent.type(screen.getByLabelText("Médico (opcional)"), "Dr. Sosa");

    await decide("Losartán", "Cambia");
    const dose = screen.getByLabelText("Dosis nueva");
    expect(dose).toHaveValue("100 mg");
    await userEvent.clear(dose);
    await userEvent.type(dose, "50 mg");
    await decide("Metformina", "Se suspende");
    await userEvent.click(button("Agregar medicamento"));
    await userEvent.type(screen.getByLabelText("Medicamento"), "Atorvastatina");
    await userEvent.type(screen.getByLabelText("Dosis"), "10 mg");
    expect(
      screen.getByText("En esta visita: 1 cambia, 1 se suspende, 1 nuevo, 1 sigue igual."),
    ).toBeVisible();
    await userEvent.click(button("Guardar visita"));

    expect(await screen.findByText("Guardamos la visita.")).toBeVisible();
    expect(router.state.location.search).toBe("?ver=medicacion");
    expect(vi.mocked(api.createVisit).mock.calls[0]?.[0]).toEqual({
      visit_date: today(),
      doctor: "Dr. Sosa",
      notes: "",
      medications: [
        { name: "Losartán", dose: "50 mg", instructions: "1 comprimido a la mañana" },
        { name: "Vitamina D", dose: "1000 UI", instructions: null },
        { name: "Atorvastatina", dose: "10 mg", instructions: "" },
      ],
    });
  });

  it("con una fecha pasada, parte de la visita anterior a ese día", async () => {
    renderRoute(NEW);
    await screen.findByRole("group", { name: "Losartán" });
    await setDate("2026-07-01");
    expect(screen.getByText(/partimos de lo que tomabas el 02\/06\/2026/)).toBeVisible();
    expect(screen.getByText("Losartán 50 mg")).toBeVisible();
    expect(screen.getByText("Omeprazol 20 mg")).toBeVisible();

    await setDate("2025-01-01");
    expect(screen.getByText(/anterior a todas las visitas/)).toBeVisible();
    expect(screen.queryByRole("group", { name: "Losartán" })).not.toBeInTheDocument();
  });

  it("la primera visita arranca con un medicamento para completar", async () => {
    vi.mocked(api.getMedication).mockResolvedValue(EMPTY);
    renderRoute(NEW);
    expect(await screen.findByLabelText("Medicamento")).toBeVisible();
    await userEvent.click(button("Quitar este medicamento"));
    await userEvent.click(button("Guardar visita"));
    expect(screen.getByText("Agregá al menos un medicamento.")).toBeVisible();
    expect(api.createVisit).not.toHaveBeenCalled();
  });

  it("marca lo que falta y lleva el foco al primer error", async () => {
    renderRoute(NEW);
    await screen.findByRole("group", { name: "Losartán" });
    await decide("Losartán", "Cambia");
    await userEvent.clear(screen.getByLabelText("Dosis nueva"));
    await userEvent.click(button("Agregar medicamento"));
    await userEvent.type(screen.getByLabelText("Medicamento"), "METFORMINA");
    await userEvent.click(button("Guardar visita"));

    expect(screen.getByLabelText("Dosis nueva")).toHaveAccessibleDescription("Falta la dosis.");
    expect(screen.getByLabelText("Medicamento")).toHaveAccessibleDescription(
      "Ya está en la lista.",
    );
    expect(screen.getByLabelText("Dosis")).toBeInvalid();
    await waitFor(() => expect(screen.getByLabelText("Dosis nueva")).toHaveFocus());

    await setDate("2999-01-01");
    expect(screen.getByText("La fecha no puede ser posterior a hoy.")).toBeVisible();
    await userEvent.clear(screen.getByLabelText("Fecha de la visita"));
    expect(screen.getByText("Falta la fecha de la visita.")).toBeVisible();
    expect(api.createVisit).not.toHaveBeenCalled();
  });

  it("si no se puede guardar, lo explica y no se pierde nada", async () => {
    vi.mocked(api.createVisit).mockRejectedValue(apiError(422, "duplicate_medication"));
    renderRoute(NEW);
    await screen.findByRole("group", { name: "Losartán" });
    await decide("Metformina", "Se suspende");
    await userEvent.click(button("Guardar visita"));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Hay un medicamento repetido. Dejá uno solo.",
    );
    expect(screen.getByText("En esta visita: 1 se suspende, 2 siguen igual.")).toBeVisible();
  });

  it("pregunta antes de salir con cambios sin guardar", async () => {
    const { router } = renderRoute(NEW);
    await screen.findByRole("group", { name: "Losartán" });
    await decide("Losartán", "Se suspende");
    await userEvent.click(screen.getByRole("link", { name: "Cancelar" }));
    await userEvent.click(await screen.findByRole("button", { name: "Seguir cargando" }));
    expect(router.state.location.pathname).toBe(NEW);
    await userEvent.click(screen.getByRole("link", { name: "Cancelar" }));
    await userEvent.click(await screen.findByRole("button", { name: "Salir sin guardar" }));
    expect(await screen.findByRole("heading", { name: "Medicación actual" })).toBeVisible();
  });
});

describe("Una visita cargada", () => {
  const URL = "/medicacion/visita-2";

  it("muestra la lista completa y las anotaciones", async () => {
    renderRoute(URL);
    expect(await screen.findByRole("heading", { name: "Visita del 15/09/2026" })).toBeVisible();
    expect(screen.getByText("Dra. Ruiz. 2 medicamentos")).toBeVisible();
    expect(
      screen.getByRole("row", { name: "Losartán 100 mg 1 comprimido a la mañana" }),
    ).toBeVisible();
    expect(screen.getByText("Control en un mes")).toBeVisible();
  });

  it("si no existe, lo dice", async () => {
    vi.mocked(api.getVisit).mockRejectedValue(apiError(404, "visit_not_found"));
    renderRoute(URL);
    expect(await screen.findByText("No encontramos esa visita.")).toBeVisible();
  });

  it("se corrige sobre su propia lista", async () => {
    renderRoute(URL);
    await userEvent.click(await screen.findByRole("link", { name: "Corregir" }));
    expect(await screen.findByLabelText("Médico (opcional)")).toHaveValue("Dra. Ruiz");
    expect(screen.getByText("2 medicamentos en esta visita.")).toBeVisible();
    await userEvent.click(button("Quitar Metformina"));
    const dose = screen.getByLabelText("Dosis");
    await userEvent.clear(dose);
    await userEvent.type(dose, "75 mg");
    await userEvent.click(button("Guardar cambios"));

    expect(await screen.findByText("Guardamos la visita.")).toBeVisible();
    expect(api.updateVisit).toHaveBeenCalledWith("visita-2", {
      visit_date: "2026-09-15",
      doctor: "Dra. Ruiz",
      notes: "Control en un mes",
      revision: 3,
      medications: [{ name: "Losartán", dose: "75 mg", instructions: "1 comprimido a la mañana" }],
    });
  });

  it("si otra pestaña la cambió, ofrece cargar la última versión", async () => {
    vi.mocked(api.updateVisit).mockRejectedValue(apiError(409, "visit_changed"));
    renderRoute(`${URL}/corregir`);
    await userEvent.click(await screen.findByRole("button", { name: "Guardar cambios" }));
    vi.mocked(api.getVisit).mockResolvedValue({ ...VISIT, doctor: "Dr. Sosa", revision: 4 });
    await userEvent.click(await screen.findByRole("button", { name: "Cargar la última versión" }));
    await waitFor(() => expect(screen.getByLabelText("Médico (opcional)")).toHaveValue("Dr. Sosa"));
  });

  it("se elimina después de confirmar", async () => {
    renderRoute(URL);
    await userEvent.click(await screen.findByRole("button", { name: "Eliminar" }));
    const dialog = screen.getByRole("dialog", { name: "¿Eliminar esta visita?" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Eliminar" }));
    expect(await screen.findByText(/Eliminamos la visita/)).toBeVisible();
    expect(vi.mocked(api.archiveVisit).mock.calls[0]?.[0]).toBe("visita-2");
  });

  it("si no se puede eliminar, lo explica", async () => {
    vi.mocked(api.archiveVisit).mockRejectedValue(apiError(404, "visit_not_found"));
    renderRoute(URL);
    await userEvent.click(await screen.findByRole("button", { name: "Eliminar" }));
    const dialog = screen.getByRole("dialog");
    await userEvent.click(within(dialog).getByRole("button", { name: "Eliminar" }));
    expect(await within(dialog).findByRole("alert")).toHaveTextContent(
      "No encontramos esa visita.",
    );
  });
});

describe("Visitas eliminadas", () => {
  const ROW = {
    id: "visita-9",
    visit_date: "2026-03-10",
    doctor: null,
    medication_count: 1,
    deleted_at: "2026-12-23T15:00:00Z",
  };
  const page = (items: (typeof ROW)[], total = items.length) => ({
    items,
    total,
    page: 1,
    page_size: 10,
  });

  it("recupera una visita", async () => {
    vi.spyOn(api, "listDeletedVisits").mockResolvedValue(page([ROW]));
    renderRoute(TAB);
    await userEvent.click(await screen.findByRole("link", { name: "Ver las visitas eliminadas" }));
    expect(await screen.findByRole("row", { name: /10\/03\/2026.*1 medicamento/ })).toBeVisible();
    await userEvent.click(button("Recuperar la visita del 10/03/2026"));
    expect(vi.mocked(api.restoreVisit).mock.calls[0]?.[0]).toBe("visita-9");
  });

  it("pasa de página, y vuelve a la primera si quedó vacía", async () => {
    vi.spyOn(api, "listDeletedVisits").mockImplementation((number) =>
      Promise.resolve({ ...page(number === 1 ? [ROW] : [], 11), page: number }),
    );
    renderRoute("/?ver=visitas-eliminadas");
    await userEvent.click(await screen.findByRole("button", { name: "Siguiente" }));
    await userEvent.click(await screen.findByRole("button", { name: "Ir a la primera página" }));
    expect(await screen.findByText("Mostrando 1 a 10 de 11")).toBeVisible();
  });

  it("sin ninguna, lo dice", async () => {
    vi.spyOn(api, "listDeletedVisits").mockResolvedValue(page([]));
    renderRoute("/?ver=visitas-eliminadas");
    expect(await screen.findByText("No hay visitas eliminadas.")).toBeVisible();
  });
});

it("reconoce el mismo medicamento escrito de otra forma", () => {
  expect(medicationKey(" LOSARTAN ")).toBe(medicationKey("Losartán"));
  expect(medicationKey("Vitamina B-12")).toBe(medicationKey("vitamina b 12"));
  expect(medicationKey("Vitamina D")).not.toBe(medicationKey("Vitamina D3"));
});
