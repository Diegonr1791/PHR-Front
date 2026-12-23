import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import * as authApi from "@/features/auth/api";
import { apiError, makeUser, renderRoute } from "@/test/render-routes";

import * as studiesApi from "./api";
import { makeResult, makeStudy } from "./test-data";
import type { Biomarker, StudyDetail } from "./types";

const PATH = "/estudios/estudio-1/revisar";

function biomarker(id: string, name: string, overrides: Partial<Biomarker> = {}): Biomarker {
  return {
    id,
    name,
    section: "clinical_chemistry",
    canonical_unit: "mg/dL",
    is_own: false,
    ...overrides,
  };
}
const CATALOG = [
  biomarker("glucosa", "Glucosa"),
  biomarker("urea", "Urea"),
  biomarker("ldl", "LDL"),
  biomarker("blancos", "Glóbulos blancos", { section: "hematology", canonical_unit: "/mm³" }),
];

function toReview(overrides: Partial<StudyDetail> = {}): StudyDetail {
  return makeStudy({
    status: "needs_review",
    study_date: "2026-06-10",
    laboratory: "Laboratorio Ejemplo",
    revision: 4,
    files: [
      {
        id: "archivo-1",
        position: 1,
        original_name: "analisis.pdf",
        content_type: "application/pdf",
        size_bytes: 4,
        created_at: "2026-12-23T15:00:00Z",
      },
    ],
    results: [makeResult()],
    ...overrides,
  });
}

async function open(study: StudyDetail) {
  vi.mocked(studiesApi.getStudy).mockResolvedValue(study);
  const view = renderRoute(PATH);
  await screen.findByRole("heading", { level: 1, name: /valores/ });
  return view;
}
const saveButton = () =>
  screen.getByRole("button", { name: /Confirmar y guardar|Guardar cambios/ });
const sent = () => vi.mocked(studiesApi.saveReview).mock.calls[0]?.[1];
async function retype(label: string, text: string) {
  await userEvent.clear(screen.getByLabelText(label));
  await userEvent.type(screen.getByLabelText(label), text);
}

beforeEach(() => {
  vi.spyOn(authApi, "getCurrentUser").mockResolvedValue(makeUser());
  vi.spyOn(studiesApi, "getStudy");
  vi.spyOn(studiesApi, "listBiomarkers").mockResolvedValue(CATALOG);
  vi.spyOn(studiesApi, "saveReview").mockResolvedValue(toReview({ status: "confirmed" }));
  vi.spyOn(studiesApi, "listStudies").mockResolvedValue({
    items: [],
    total: 0,
    page: 1,
    page_size: 100,
  });
});
afterEach(() => vi.restoreAllMocks());

describe("Revisar los valores", () => {
  it("clasifica un estudio ya leído cuya referencia aclara la edad", async () => {
    const reference_printed = "Masculino: Mayor a 19 años: 40 - 130 U/L";
    await open(
      toReview({
        results: [
          makeResult({
            value_printed: "210",
            value_numeric: 210,
            unit_printed: "U/L",
            reference_printed,
            ref_low: null,
            ref_high: null,
            level: null,
          }),
        ],
      }),
    );
    expect(screen.getByRole("row", { name: /Glucosa/ })).toHaveTextContent("Alto");
    await userEvent.click(saveButton());
    await waitFor(() =>
      expect(sent()?.results).toMatchObject([{ reference_printed, ref_low: 40, ref_high: 130 }]),
    );
  });

  it("sin dudas se puede confirmar, y manda los números tal como vinieron", async () => {
    const { router } = await open(toReview());
    expect(screen.getByRole("heading", { name: "Química clínica" })).toBeVisible();
    expect(screen.getByRole("rowheader", { name: /Glucosa/ })).toHaveTextContent(
      "En el informe: GLUCEMIA",
    );
    expect(screen.getByTitle("Informe original: analisis.pdf")).toHaveAttribute(
      "src",
      "/api/v1/records/estudio-1/files/archivo-1/content#navpanes=0&view=FitH",
    );
    await userEvent.click(saveButton());

    expect(await screen.findByText("Guardamos el estudio.")).toBeVisible();
    expect(router.state.location.pathname).toBe("/");
    expect(sent()).toEqual({
      revision: 4,
      study_date: "2026-06-10",
      laboratory: "Laboratorio Ejemplo",
      notes: "",
      results: [
        {
          id: "fila-1",
          biomarker_id: "glucosa",
          name_printed: "GLUCEMIA",
          value_printed: "97",
          unit_printed: "mg/dL",
          reference_printed: "70 a 100",
          value_numeric: 97,
          ref_low: 70,
          ref_high: 100,
        },
      ],
    });
  });

  it("no deja confirmar hasta resolver cada duda", async () => {
    await open(
      toReview({
        study_date: null,
        results: [
          makeResult({
            id: "a",
            biomarker_id: "blancos",
            name_printed: "LEUCOCITOS",
            value_printed: "6.800",
            value_numeric: 6800,
            issues: ["ambiguous_number"],
          }),
          makeResult({ id: "b", value_printed: "" }),
        ],
      }),
    );
    expect(screen.getByRole("status")).toHaveTextContent("Hay 3 datos para revisar.");
    expect(screen.getByText(/Lo tomamos como 6800\./)).toBeVisible();
    expect(saveButton()).toBeDisabled();

    await userEvent.click(screen.getByRole("button", { name: "Es correcto: Glóbulos blancos" }));
    await userEvent.type(screen.getByLabelText("Valor de Glucosa"), "97");
    expect(saveButton()).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Fecha del estudio"), {
      target: { value: "2026-06-10" },
    });
    expect(screen.getByText("10 de junio de 2026")).toBeVisible();
    expect(saveButton()).toBeEnabled();
    expect(screen.getByText("2 valores listos para guardar.")).toBeVisible();
  });

  it("al corregir vuelve a interpretar el valor y la referencia", async () => {
    await open(toReview());
    await retype("Valor de Glucosa", "1.234");
    expect(screen.getByText("Lo tomamos como 1234.")).toBeVisible();
    expect(screen.getByText("Alto")).toBeVisible();
    await retype("Valor de Glucosa", "9O");
    expect(screen.getByText(/No es un número/)).toBeVisible();
    await retype("Valor de Glucosa", "0,8");
    await retype("Referencia de Glucosa", "Hasta 1,5");
    expect(screen.getByText("Normal")).toBeVisible();

    await userEvent.click(saveButton());
    expect(sent()?.results[0]).toMatchObject({
      value_printed: "0,8",
      value_numeric: 0.8,
      ref_low: null,
      ref_high: 1.5,
    });
  });

  it("deja asignar un análisis no reconocido, y avisa si queda repetido", async () => {
    await open(
      toReview({
        results: [
          makeResult(),
          makeResult({
            id: "b",
            biomarker_id: null,
            name_printed: "COL. LDL CALC.",
            issues: ["unknown_biomarker"],
          }),
        ],
      }),
    );
    const picker = () => screen.getByLabelText("Análisis de COL. LDL CALC.");
    await userEvent.selectOptions(picker(), "Glucosa");
    expect(screen.getAllByText(/Está más de una vez/)).toHaveLength(2);
    expect(saveButton()).toBeDisabled();

    await userEvent.click(
      screen.getAllByRole("button", { name: "Cambiar el análisis de Glucosa" })[1]!,
    );
    await userEvent.selectOptions(picker(), "LDL");
    await userEvent.click(saveButton());
    expect(sent()?.results[1]).toMatchObject({
      id: "b",
      biomarker_id: "ldl",
      name_printed: "COL. LDL CALC.",
    });
  });

  it("agrega al catálogo un análisis que no está", async () => {
    const own = biomarker("propio", "Vitamina D", { is_own: true, canonical_unit: "ng/mL" });
    vi.spyOn(studiesApi, "createBiomarker")
      .mockRejectedValueOnce(apiError(409, "biomarker_exists"))
      .mockImplementation(() => {
        vi.mocked(studiesApi.listBiomarkers).mockResolvedValue([...CATALOG, own]);
        return Promise.resolve(own);
      });
    await open(
      toReview({
        results: [
          makeResult({
            biomarker_id: null,
            name_printed: "Vitamina D",
            unit_printed: "ng/mL",
            issues: ["unknown_biomarker"],
          }),
        ],
      }),
    );
    await userEvent.selectOptions(
      screen.getByLabelText("Análisis de Vitamina D"),
      "No está en la lista: agregarlo",
    );
    const group = screen.getByRole("group", { name: "Análisis nuevo" });
    await userEvent.click(within(group).getByRole("button", { name: "Agregar" }));
    expect(await within(group).findByRole("alert")).toHaveTextContent("ya está en la lista");
    await userEvent.click(within(group).getByRole("button", { name: "Agregar" }));

    await waitFor(() => expect(saveButton()).toBeEnabled());
    expect(vi.mocked(studiesApi.createBiomarker).mock.calls[0]?.[0]).toEqual({
      name: "Vitamina D",
      section: "clinical_chemistry",
      canonical_unit: "ng/mL",
    });
    await userEvent.click(saveButton());
    expect(sent()?.results[0]?.biomarker_id).toBe("propio");
  });

  it("ofrece agregar lo que figura en el informe y no se leyó", async () => {
    await open(
      toReview({
        warnings: [
          { code: "missing_row", name: "Urea" },
          { code: "missing_row", name: "LDL" },
          { code: "no_text", name: null },
        ],
      }),
    );
    expect(screen.getByText(/es una foto o está escaneado/)).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: /No hace falta.*LDL/ }));
    await userEvent.click(screen.getByRole("button", { name: /Agregarlo.*Urea/ }));
    await userEvent.type(screen.getByLabelText("Valor de Urea"), "34");
    await userEvent.click(saveButton());
    expect(sent()?.results[1]).toMatchObject({
      id: null,
      biomarker_id: "urea",
      name_printed: "Urea",
      value_numeric: 34,
      unit_printed: "mg/dL",
    });
  });

  it("lo que falta y no está en el catálogo se agrega con su nombre", async () => {
    await open(toReview({ warnings: [{ code: "missing_row", name: "Ferritina" }] }));
    await userEvent.click(screen.getByRole("button", { name: /Agregarlo.*Ferritina/ }));
    await userEvent.type(screen.getByLabelText("Valor de Ferritina"), "88");
    await userEvent.click(screen.getByRole("button", { name: "Dejarlo así: Ferritina" }));
    await userEvent.click(saveButton());
    expect(sent()?.results[1]).toMatchObject({ biomarker_id: null, name_printed: "Ferritina" });
  });

  it("quita una fila, y se puede deshacer", async () => {
    await open(
      toReview({ results: [makeResult(), makeResult({ id: "b", biomarker_id: "urea" })] }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Quitar Glucosa" }));
    await userEvent.click(screen.getByRole("button", { name: "Quitar Urea" }));
    expect(saveButton()).toBeDisabled();
    await userEvent.click(screen.getAllByRole("button", { name: "Deshacer" })[1]!);
    await userEvent.click(saveButton());
    expect(sent()?.results.map(({ id }) => id)).toEqual(["b"]);
  });

  it("si se guardó desde otra pestaña, permite cargar la última versión", async () => {
    vi.mocked(studiesApi.saveReview).mockRejectedValueOnce(apiError(409, "record_changed"));
    await open(toReview());
    await retype("Valor de Glucosa", "90");
    await userEvent.click(saveButton());
    expect(await screen.findByText(/se modificó en otra pestaña/)).toBeVisible();

    vi.mocked(studiesApi.getStudy).mockResolvedValue(
      toReview({ revision: 5, results: [makeResult({ value_printed: "95", value_numeric: 95 })] }),
    );
    await userEvent.click(screen.getByRole("button", { name: "Cargar la última versión" }));
    await waitFor(() => expect(screen.getByLabelText("Valor de Glucosa")).toHaveValue("95"));
    await userEvent.click(saveButton());
    await waitFor(() =>
      expect(vi.mocked(studiesApi.saveReview).mock.lastCall?.[1].revision).toBe(5),
    );
  });

  it("avisa antes de salir si hay correcciones sin guardar", async () => {
    // jsdom puede no traer el diálogo modal.
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.open = true;
    };
    const { router } = await open(toReview());
    await retype("Valor de Glucosa", "90");
    await userEvent.click(screen.getByRole("link", { name: "Volver a Mi historia" }));
    const dialog = screen.getByRole("dialog", { name: "¿Salir sin guardar?" });
    await userEvent.click(within(dialog).getByRole("button", { name: "Seguir revisando" }));
    expect(screen.getByLabelText("Valor de Glucosa")).toHaveValue("90");

    await userEvent.click(screen.getByRole("link", { name: "Volver a Mi historia" }));
    await userEvent.click(screen.getByRole("button", { name: "Salir sin guardar" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
  });

  it("si la lectura falló, permite cargar los valores a mano", async () => {
    await open(toReview({ status: "failed", study_date: "2026-06-10", results: [] }));
    expect(screen.getByText("Elegí el análisis.")).toBeVisible();
    await userEvent.selectOptions(screen.getByLabelText("Análisis"), "Glucosa");
    await userEvent.type(screen.getByLabelText("Valor de Glucosa"), "97");
    await userEvent.click(saveButton());
    expect(sent()?.results).toMatchObject([{ id: null, name_printed: "Glucosa" }]);
  });

  it("corrige un estudio ya confirmado", async () => {
    await open(toReview({ status: "confirmed" }));
    expect(screen.getByRole("button", { name: "Guardar cambios" })).toBeEnabled();
  });

  it("si todavía se está leyendo, muestra el avance", async () => {
    vi.spyOn(studiesApi, "getReadingStatus").mockResolvedValue({
      status: "processing",
      error_code: null,
    });
    vi.mocked(studiesApi.getStudy).mockResolvedValue(makeStudy({ status: "processing" }));
    renderRoute(PATH);
    expect(await screen.findByText("Estamos leyendo tu estudio")).toBeVisible();
  });

  it("muestra las fotos y permite cambiar de archivo", async () => {
    const [file] = toReview().files;
    await open(
      toReview({
        files: [
          { ...file!, original_name: "hoja 1.jpg", content_type: "image/jpeg" },
          { ...file!, id: "archivo-2", original_name: "hoja 2.jpg", content_type: "image/jpeg" },
        ],
      }),
    );
    expect(screen.getByAltText("Informe original: hoja 1.jpg")).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: "Archivo 2" }));
    const photo = screen.getByAltText("Informe original: hoja 2.jpg");
    fireEvent.error(photo);
    expect(screen.getByRole("alert")).toHaveTextContent("No pudimos mostrar la foto");
  });
});
