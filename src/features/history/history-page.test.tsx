import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import * as authApi from "@/features/auth/api";
import * as evolutionApi from "@/features/evolution/api";
import { makePoint, makeSeries } from "@/features/evolution/test-data";
import type { Evolution } from "@/features/evolution/types";
import * as studiesApi from "@/features/studies/api";
import { makeResult, makeRow, makeStudy } from "@/features/studies/test-data";
import type { Biomarker, StudyPage, StudyRow } from "@/features/studies/types";
import { apiError, makeUser, renderRoute } from "@/test/render-routes";

function page(items: StudyRow[], total = items.length): StudyPage {
  return { items, total, page: 1, page_size: 20 };
}

const EVOLUTION: Evolution = {
  section: "clinical_chemistry",
  sections: [
    { section: "clinical_chemistry", biomarkers_count: 3, out_of_range_count: 1 },
    { section: "hematology", biomarkers_count: 2, out_of_range_count: 0 },
    { section: "hemostasis", biomarkers_count: 0, out_of_range_count: 0 },
    { section: "viral_markers", biomarkers_count: 1, out_of_range_count: 0 },
    { section: "immunology", biomarkers_count: 0, out_of_range_count: 0 },
  ],
  records: [
    { id: "estudio-0", study_date: "2025-05-14", laboratory: "Laboratorio Muestra" },
    { id: "estudio-1", study_date: "2026-06-10", laboratory: "Laboratorio Ejemplo" },
  ],
  series: [
    makeSeries({
      points: [
        makePoint({ record_id: "estudio-0", study_date: "2025-05-14", value: 90 }),
        makePoint({ change: 7, change_percent: 7.8 }),
      ],
    }),
    makeSeries({
      biomarker_id: "ldl",
      name: "LDL",
      points: [makePoint({ value: 141, ref_low: null, ref_high: 130, level: "high" })],
    }),
    makeSeries({
      biomarker_id: "bilirrubina",
      name: "Bilirrubina directa",
      points: [],
      hidden: [
        {
          record_id: "estudio-1",
          study_date: "2026-06-10",
          value_printed: "< 0,10",
          unit_printed: "mg/dL",
          reason: "not_numeric",
        },
      ],
    }),
  ],
};

const CATALOG: Biomarker[] = [
  {
    id: "glucosa",
    name: "Glucosa",
    section: "clinical_chemistry",
    canonical_unit: "mg/dL",
    is_own: false,
  },
];

beforeEach(() => {
  // jsdom puede no traer el diálogo modal.
  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    this.open = true;
  };
  vi.spyOn(authApi, "getCurrentUser").mockResolvedValue(makeUser());
  vi.spyOn(studiesApi, "listStudies").mockResolvedValue(page([makeRow()]));
  vi.spyOn(studiesApi, "listBiomarkers").mockResolvedValue(CATALOG);
  vi.spyOn(studiesApi, "archiveStudy").mockResolvedValue();
  vi.spyOn(studiesApi, "restoreStudy").mockResolvedValue();
  vi.spyOn(evolutionApi, "getEvolution").mockImplementation((section) =>
    Promise.resolve({ ...EVOLUTION, section }),
  );
});
afterEach(() => vi.restoreAllMocks());

describe("Evolución", () => {
  it("abre en química clínica, con lo que está fuera de referencia destacado y primero", async () => {
    renderRoute("/");
    expect(await screen.findByRole("heading", { name: "Química clínica" })).toBeVisible();
    expect(screen.getByText("1 estudio. El último es del 10/06/2026.")).toBeVisible();
    expect(screen.getByRole("button", { name: /Química clínica/ })).toHaveTextContent(
      "1 fuera de referencia",
    );
    expect(screen.getByRole("button", { name: /Hemostasia/ })).toHaveTextContent("sin valores");
    expect(screen.getByRole("button", { name: "LDL 141 Alto" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    // De a un análisis por vez.
    expect(screen.getAllByRole("article")).toHaveLength(1);
    expect(screen.getByRole("article", { name: "LDL" })).toBeVisible();
  });

  it("se elige qué análisis se ven en el gráfico, y queda en la dirección", async () => {
    const { router } = renderRoute("/");
    const names = () =>
      within(screen.getByRole("group", { name: "Análisis para destacar" }))
        .getAllByRole("button")
        .map((button) => button.textContent);
    // Lo que no se puede graficar no se muestra de entrada.
    const picker = await screen.findByRole("button", { name: "2 de 3 análisis" });
    expect(names()).toEqual(["LDL 141 Alto", "Glucosa 97"]);

    await userEvent.click(picker);
    await userEvent.click(screen.getByRole("checkbox", { name: "Glucosa" }));
    expect(names()).toEqual(["LDL 141 Alto"]);
    expect(router.state.location.search).toBe("?analisis=ldl");
    await userEvent.click(screen.getByRole("button", { name: "Ninguno" }));
    expect(screen.getByText(/Elegí al menos un análisis/)).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Todos" }));
    expect(screen.getByRole("button", { name: "Todos los análisis" })).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Fuera de referencia" }));
    expect(names()).toEqual(["LDL 141 Alto"]);

    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("checkbox")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "1 de 3 análisis" })).toHaveFocus();
  });

  it("si los resultados son palabras, los compara en la tabla y sin gráfico", async () => {
    const text = (record_id: string, study_date: string) => ({
      record_id,
      study_date,
      value_printed: "No reactivo",
      unit_printed: null,
      reason: "not_numeric" as const,
    });
    vi.mocked(evolutionApi.getEvolution).mockResolvedValue({
      ...EVOLUTION,
      section: "viral_markers",
      series: [
        makeSeries({
          biomarker_id: "hbsag",
          name: "Hepatitis B: HBsAg",
          unit: "",
          points: [],
          hidden: [text("estudio-0", "2025-05-14"), text("estudio-1", "2026-06-10")],
        }),
      ],
    });
    renderRoute("/?seccion=viral_markers");

    expect(await screen.findByRole("heading", { name: "Marcadores virales" })).toBeVisible();
    expect(screen.getByText(/se comparan en la tabla y no en un gráfico/)).toBeVisible();
    expect(screen.queryByRole("button", { name: /análisis$/ })).not.toBeInTheDocument();
    expect(
      screen.getByRole("row", { name: /Hepatitis B: HBsAg.*No reactivo.*No reactivo/ }),
    ).toBeVisible();
    expect(screen.getByRole("article")).toHaveTextContent("Resultado de cada estudio:");
  });

  it("recorre los gráficos individuales con la lista y con las flechas", async () => {
    renderRoute("/");
    await userEvent.selectOptions(await screen.findByLabelText("Análisis"), "Glucosa");
    expect(screen.getByRole("article", { name: "Glucosa" })).toHaveTextContent("2 de 3");
    await userEvent.click(screen.getByRole("button", { name: "Análisis siguiente" }));
    expect(screen.getByRole("article", { name: "Bilirrubina directa" })).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Análisis siguiente" }));
    expect(screen.getByRole("article", { name: "LDL" })).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Análisis anterior" }));
    expect(screen.getByRole("article", { name: "Bilirrubina directa" })).toBeVisible();
  });

  it("muestra los valores reales en una tabla, con lo que no se puede graficar", async () => {
    renderRoute("/?analisis=ldl,glucosa,bilirrubina");
    const table = await screen.findByRole("table", { name: /Valores de química clínica/ });
    expect(within(table).getByRole("row", { name: /^Glucosa/ })).toHaveTextContent(
      "Glucosa70 a 100 mg/dL9097",
    );
    expect(within(table).getByRole("row", { name: /^LDL/ })).toHaveTextContent("Sin dato141 Alto");
    expect(within(table).getByRole("row", { name: /^Bilirrubina/ })).toHaveTextContent(
      "< 0,10 mg/dL",
    );
    expect(screen.getByText(/No se pueden ubicar.*Bilirrubina directa\./)).toBeVisible();
  });

  it("de un punto se llega al estudio del que salió", async () => {
    renderRoute("/?detalle=glucosa");
    const card = await screen.findByRole("article", { name: "Glucosa" });
    expect(card).toHaveTextContent("+7,8%");
    await userEvent.click(
      within(card).getByRole("button", {
        name: "Glucosa, 10/06/2026: 97 mg/dL, normal. Variación: +7 mg/dL",
      }),
    );
    expect(card).toHaveTextContent("10/06/2026, Laboratorio Ejemplo");
    expect(within(card).getByRole("link", { name: "Ver el estudio" })).toHaveAttribute(
      "href",
      "/estudios/estudio-1",
    );
  });

  it("destaca otro análisis al elegir su nombre", async () => {
    renderRoute("/");
    const glucose = await screen.findByRole("button", { name: "Glucosa 97" });
    await userEvent.click(glucose);
    expect(glucose).toHaveAttribute("aria-pressed", "true");
  });

  it("cambia de sección y de período, y lo recuerda en la dirección", async () => {
    const { router } = renderRoute("/");
    await userEvent.click(await screen.findByRole("button", { name: /Hemograma/ }));
    expect(await screen.findByRole("heading", { name: "Hemograma" })).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "1 año" }));
    await waitFor(() =>
      expect(evolutionApi.getEvolution).toHaveBeenLastCalledWith(
        "hematology",
        expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      ),
    );
    expect(router.state.location.search).toBe("?seccion=hematology&periodo=1");
  });

  it("avisa si el período no tiene valores", async () => {
    vi.mocked(evolutionApi.getEvolution).mockResolvedValue({ ...EVOLUTION, series: [] });
    renderRoute("/?periodo=1");
    expect(
      await screen.findByText("No hay valores de química clínica en este período."),
    ).toBeVisible();
  });

  it("si los gráficos fallan, permite reintentar", async () => {
    vi.mocked(evolutionApi.getEvolution).mockRejectedValueOnce(apiError(500, "internal_error"));
    renderRoute("/");
    await userEvent.click(await screen.findByRole("button", { name: /reintentar|de nuevo/i }));
    expect(await screen.findByRole("heading", { name: "Química clínica" })).toBeVisible();
  });
});

describe("Estudios", () => {
  it("sin nada confirmado abre la lista", async () => {
    vi.mocked(studiesApi.listStudies).mockResolvedValue(
      page([makeRow({ status: "needs_review", out_of_range_count: null })]),
    );
    renderRoute("/");
    expect(await screen.findByRole("row", { name: /Sin confirmar.*A revisar/ })).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Evolución" }));
    expect(screen.getByText(/Los gráficos aparecen cuando confirmás/)).toBeVisible();
    expect(evolutionApi.getEvolution).not.toHaveBeenCalled();
  });

  it("pasa de página, y siempre dice cuántos hay", async () => {
    vi.mocked(studiesApi.listStudies).mockImplementation(({ page: number }) =>
      Promise.resolve({ ...page([makeRow()], 11), page: number }),
    );
    const { router } = renderRoute("/?ver=estudios");
    expect(await screen.findByText("Mostrando 1 a 10 de 11")).toBeVisible();
    expect(screen.getByRole("button", { name: "Anterior" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Siguiente" }));
    expect(await screen.findByText("Mostrando 11 a 11 de 11")).toBeVisible();
    expect(screen.getByRole("button", { name: "Siguiente" })).toBeDisabled();
    expect(router.state.location.search).toContain("pagina=2");
  });

  it("ordena por cualquier columna y vuelve a la primera página", async () => {
    vi.mocked(studiesApi.listStudies).mockResolvedValue(page([makeRow()], 11));
    const { router } = renderRoute("/?ver=estudios&pagina=2");
    const column = (name: string) => screen.getByRole("columnheader", { name });
    const sortBy = (name: string) =>
      userEvent.click(within(column(name)).getByRole("button", { name }));

    expect(await screen.findByRole("columnheader", { name: "Fecha" })).toHaveAttribute(
      "aria-sort",
      "descending",
    );
    for (const [name, sort, order] of [
      ["Laboratorio", "laboratory", "asc"],
      ["Laboratorio", "laboratory", "desc"],
      ["Fuera de referencia", "out_of_range_count", "desc"],
      ["Subido", "created_at", "desc"],
      ["Estado", "status", "asc"],
      ["Fecha", "study_date", "desc"],
      ["Fecha", "study_date", "asc"],
    ] as const) {
      await sortBy(name);
      await waitFor(() =>
        expect(studiesApi.listStudies).toHaveBeenLastCalledWith(
          expect.objectContaining({ deleted: false, page: 1, sort, order }),
        ),
      );
      expect(column(name)).toHaveAttribute(
        "aria-sort",
        order === "asc" ? "ascending" : "descending",
      );
    }
    expect(router.state.location.search).toBe("?ver=estudios&pagina=1&orden=fecha&sentido=asc");
  });

  it("si la página quedó vacía, ofrece volver a la primera", async () => {
    vi.mocked(studiesApi.listStudies).mockImplementation(({ page: number }) =>
      Promise.resolve(page(number === 1 ? [makeRow()] : [], 1)),
    );
    renderRoute("/?ver=estudios&pagina=3");
    await userEvent.click(await screen.findByRole("button", { name: "Ir a la primera página" }));
    expect(await screen.findByText("Mostrando 1 a 1 de 1")).toBeVisible();
  });

  it("recupera un estudio eliminado", async () => {
    vi.mocked(studiesApi.listStudies).mockImplementation(({ deleted }) =>
      Promise.resolve(page(deleted ? [makeRow({ deleted_at: "2026-12-23T15:00:00Z" })] : [])),
    );
    renderRoute("/");
    await userEvent.click(await screen.findByRole("link", { name: "Ver los estudios eliminados" }));
    await userEvent.click(
      await screen.findByRole("button", { name: "Recuperar el estudio del 10/06/2026" }),
    );
    expect(vi.mocked(studiesApi.restoreStudy).mock.calls[0]?.[0]).toBe("estudio-1");
  });

  it("compara dos estudios, el más viejo primero", async () => {
    vi.mocked(studiesApi.listStudies).mockResolvedValue(
      page([
        makeRow(),
        makeRow({ id: "estudio-0", study_date: "2025-05-14" }),
        makeRow({ id: "estudio-x", study_date: "2024-01-02" }),
      ]),
    );
    vi.spyOn(studiesApi, "getStudy").mockImplementation((id) =>
      Promise.resolve(
        id === "estudio-1"
          ? makeStudy({
              id,
              status: "confirmed",
              study_date: "2026-06-10",
              results: [
                makeResult({ value_printed: "118", value_numeric: 118, level: "high" }),
                makeResult({ id: "b", biomarker_id: null, name_printed: "Ferritina" }),
              ],
            })
          : makeStudy({
              id,
              status: "confirmed",
              study_date: "2025-05-14",
              results: [
                makeResult({ value_printed: "100", value_numeric: 100 }),
                makeResult({
                  id: "b",
                  biomarker_id: null,
                  name_printed: "ferritina",
                  unit_printed: "ng/mL",
                }),
              ],
            }),
      ),
    );
    renderRoute("/?ver=estudios");
    expect(await screen.findByRole("button", { name: "Comparar" })).toBeDisabled();
    await userEvent.click(screen.getByLabelText("Comparar el estudio del 10/06/2026"));
    await userEvent.click(screen.getByLabelText("Comparar el estudio del 14/05/2025"));
    expect(screen.getByLabelText("Comparar el estudio del 02/01/2024")).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Comparar" }));

    const row = await screen.findByRole("row", { name: /^Glucosa/ });
    expect(row).toHaveTextContent(/100 mg\/dL.*118 Alto mg\/dL.*\+18 \(\+18%\)/);
    expect(screen.getByRole("row", { name: /^Ferritina/ })).toHaveTextContent("Otra unidad");
  });
});

describe("Detalle de un estudio", () => {
  const STUDY = makeStudy({
    status: "confirmed",
    study_date: "2026-06-10",
    laboratory: "Laboratorio Ejemplo",
    notes: "Control anual",
    files: [
      {
        id: "archivo-1",
        position: 1,
        original_name: "analisis.pdf",
        content_type: "application/pdf",
        size_bytes: 2048,
        created_at: "2026-12-23T15:00:00Z",
      },
    ],
    results: [
      makeResult({ value_printed: "118", value_numeric: 118, level: "high" }),
      makeResult({
        id: "b",
        biomarker_id: null,
        name_printed: "Ferritina",
        value_printed: "Negativo",
        level: null,
      }),
    ],
  });
  beforeEach(() => {
    vi.spyOn(studiesApi, "getStudy").mockResolvedValue(STUDY);
  });

  it("muestra los valores impresos, las notas y los originales", async () => {
    renderRoute("/estudios/estudio-1");
    expect(await screen.findByRole("heading", { name: "Estudio del 10/06/2026" })).toBeVisible();
    expect(screen.getByText("Laboratorio Ejemplo. 2 valores, 1 fuera de referencia")).toBeVisible();
    expect(await screen.findByRole("row", { name: /Glucosa.*118 mg\/dL.*Alto/ })).toBeVisible();
    expect(
      within(screen.getByRole("region", { name: "Otros valores" })).getByRole("row", {
        name: /Ferritina.*Negativo.*Sin clasificar/,
      }),
    ).toBeVisible();
    expect(screen.getByText("Control anual")).toBeVisible();
    expect(screen.getByRole("link", { name: "Descargar analisis.pdf" })).toHaveAttribute(
      "download",
      "analisis.pdf",
    );
    expect(screen.getByRole("link", { name: "Corregir" })).toHaveAttribute(
      "href",
      "/estudios/estudio-1/revisar",
    );
  });

  it("elimina recién después de confirmar", async () => {
    vi.mocked(studiesApi.archiveStudy).mockRejectedValueOnce(apiError(500, "internal_error"));
    const { router } = renderRoute("/estudios/estudio-1");
    await userEvent.click(await screen.findByRole("button", { name: "Eliminar" }));
    expect(studiesApi.archiveStudy).not.toHaveBeenCalled();
    const dialog = screen.getByRole("dialog", { name: "¿Eliminar este estudio?" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Eliminar" }));
    expect(await within(dialog).findByRole("alert")).toBeVisible();
    await userEvent.click(within(dialog).getByRole("button", { name: "Eliminar" }));
    expect(await screen.findByText(/Eliminamos el estudio/)).toBeVisible();
    expect(router.state.location.search).toBe("?ver=estudios");
  });
});
