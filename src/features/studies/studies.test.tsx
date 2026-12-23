import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import * as authApi from "@/features/auth/api";
import { apiError, makeUser, renderRoute } from "@/test/render-routes";

import * as studiesApi from "./api";
import { SLOW_READING_MS } from "./study-page";
import type { StudyDetail, StudyFile, StudyPage, StudyRow } from "./types";

const ID = "estudio-1";

function study(overrides: Partial<StudyDetail> = {}): StudyDetail {
  return {
    id: ID,
    status: "draft",
    study_date: null,
    laboratory: null,
    error_code: null,
    files: [],
    results: [],
    warnings: [],
    ...overrides,
  };
}

function saved(overrides: Partial<StudyFile> = {}): StudyFile {
  return {
    id: "archivo-1",
    position: 1,
    original_name: "analisis.pdf",
    content_type: "application/pdf",
    size_bytes: 4,
    created_at: "2026-12-23T15:00:00Z",
    ...overrides,
  };
}

function page(items: StudyRow[]): StudyPage {
  return { items, total: items.length, page: 1, page_size: 100 };
}

const PDF = new File(["%PDF"], "analisis.pdf", { type: "application/pdf" });
const PHOTO = new File(["foto"], "hoja 2.jpg", { type: "image/jpeg" });
const readButton = () => screen.getByRole("button", { name: "Leer estudio" });

beforeEach(() => {
  vi.spyOn(authApi, "getCurrentUser").mockResolvedValue(makeUser());
  vi.spyOn(studiesApi, "listStudies").mockResolvedValue(page([]));
  vi.spyOn(studiesApi, "createStudy").mockResolvedValue(study());
  vi.spyOn(studiesApi, "getStudy").mockResolvedValue(study({ status: "processing" }));
  vi.spyOn(studiesApi, "removeFile").mockResolvedValue();
  vi.spyOn(studiesApi, "archiveStudy").mockResolvedValue();
  vi.spyOn(studiesApi, "getReadingStatus").mockResolvedValue({
    status: "processing",
    error_code: null,
  });
  vi.spyOn(studiesApi, "startReading").mockResolvedValue({
    status: "processing",
    error_code: null,
  });
  vi.spyOn(studiesApi, "uploadFile").mockImplementation((_, file) =>
    Promise.resolve({ ...saved({ id: file.name, original_name: file.name }), duplicate_of: null }),
  );
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Mi historia", () => {
  it("sin estudios invita a subir el primero", async () => {
    const { router } = renderRoute("/");
    await userEvent.click(await screen.findByRole("link", { name: "Subir mi primer estudio" }));
    expect(router.state.location.pathname).toBe("/estudios/nuevo");
  });

  it("lista los estudios con su estado", async () => {
    vi.mocked(studiesApi.listStudies).mockResolvedValue(
      page([
        {
          id: ID,
          status: "needs_review",
          study_date: "2026-06-10",
          laboratory: "Laboratorio Ejemplo",
          created_at: "2026-12-23T15:00:00Z",
        },
        {
          id: "estudio-2",
          status: "processing",
          study_date: null,
          laboratory: null,
          created_at: "2026-12-23T15:00:00Z",
        },
      ]),
    );
    renderRoute("/");

    const link = await screen.findByRole("link", { name: "10/06/2026" });
    expect(link).toHaveAttribute("href", `/estudios/${ID}`);
    expect(screen.getByRole("row", { name: /Laboratorio Ejemplo.*A revisar/ })).toBeVisible();
    expect(screen.getByRole("row", { name: /Sin fecha.*Procesando/ })).toBeVisible();
    expect(screen.getByRole("link", { name: "Subir estudio" })).toBeVisible();
  });

  it("si no se puede cargar, permite reintentar", async () => {
    vi.mocked(studiesApi.listStudies).mockRejectedValueOnce(apiError(500, "internal_error"));
    renderRoute("/");
    await userEvent.click(await screen.findByRole("button", { name: /reintentar|de nuevo/i }));
    expect(await screen.findByText("Todavía no hay estudios cargados")).toBeVisible();
  });
});

describe("Subir un estudio", () => {
  async function openAndChoose(...files: File[]) {
    const view = renderRoute("/estudios/nuevo");
    const input = await screen.findByLabelText("Archivos del estudio");
    // `fireEvent` en lugar de `upload`, que descarta los formatos que no están en `accept`.
    if (files.length > 0) fireEvent.change(input, { target: { files } });
    return view;
  }

  it("sube los archivos en orden, pide la lectura y muestra el avance", async () => {
    const { router } = await openAndChoose(PDF, PHOTO);
    expect(screen.getByRole("heading", { name: "2 archivos" })).toBeVisible();
    await userEvent.click(readButton());

    expect(
      await screen.findByRole("heading", { name: "Estamos leyendo tu estudio" }),
    ).toBeVisible();
    expect(router.state.location.pathname).toBe(`/estudios/${ID}`);
    expect(vi.mocked(studiesApi.uploadFile).mock.calls.map(([, file]) => file.name)).toEqual([
      "analisis.pdf",
      "hoja 2.jpg",
    ]);
    expect(studiesApi.startReading).toHaveBeenCalledTimes(1);
  });

  it("un aviso de avance que llega tarde no deja el archivo como si siguiera subiendo", async () => {
    vi.mocked(studiesApi.startReading).mockRejectedValue(apiError(503, "ai_unavailable"));
    vi.mocked(studiesApi.uploadFile).mockImplementation((_, __, onProgress) => {
      setTimeout(() => onProgress(100), 20);
      return Promise.resolve({ ...saved(), duplicate_of: null });
    });
    await openAndChoose(PDF);
    await userEvent.click(readButton());
    expect(await screen.findByRole("alert")).toBeVisible();
    await act(() => new Promise((resolve) => setTimeout(resolve, 40)));
    expect(screen.getByText(/KB, guardado/)).toBeVisible();
  });

  it("no crea nada hasta que se pide la lectura, y sin archivos no se puede pedir", async () => {
    await openAndChoose();
    expect(readButton()).toBeDisabled();
    fireEvent.drop(screen.getByTestId("drop-zone"), { dataTransfer: { files: [PDF] } });
    expect(readButton()).toBeEnabled();
    expect(studiesApi.createStudy).not.toHaveBeenCalled();
  });

  it("explica por qué un archivo no sirve y deja seguir al quitarlo", async () => {
    const big = new File(["x"], "grande.png");
    Object.defineProperty(big, "size", { value: 34 * 1024 * 1024 });
    await openAndChoose(PDF, big, new File(["x"], "notas.docx"), new File([], "vacio.pdf"));

    expect(screen.getByText(/Pesa 34 MB y el máximo es 20 MB/)).toBeVisible();
    expect(screen.getByText(/Este formato no sirve/)).toBeVisible();
    expect(screen.getByText(/El archivo está vacío/)).toBeVisible();
    expect(readButton()).toBeDisabled();
    for (const name of ["grande.png", "notas.docx", "vacio.pdf"]) {
      await userEvent.click(screen.getByRole("button", { name: `Quitar ${name}` }));
    }
    expect(readButton()).toBeEnabled();
  });

  it("no agrega dos veces el mismo archivo ni más de diez", async () => {
    await openAndChoose(PDF, PDF);
    expect(screen.getByRole("heading", { name: "1 archivo" })).toBeVisible();
    const more = Array.from({ length: 11 }, (_, i) => new File(["x"], `hoja-${i}.png`));
    fireEvent.change(screen.getByLabelText("Archivos del estudio"), { target: { files: more } });
    expect(screen.getByRole("heading", { name: "10 archivos" })).toBeVisible();
    expect(screen.getByRole("alert")).toHaveTextContent("hasta 10 archivos");
  });

  it("si el servidor rechaza un archivo, lo marca y no pide la lectura", async () => {
    vi.mocked(studiesApi.uploadFile).mockRejectedValueOnce(apiError(422, "unreadable_file"));
    await openAndChoose(PDF, PHOTO);
    await userEvent.click(readButton());

    expect(await screen.findByText(/Está dañado o tiene contraseña/)).toBeVisible();
    await waitFor(() => expect(screen.getByText(/guardado/)).toBeVisible());
    expect(readButton()).toBeDisabled();
    expect(studiesApi.startReading).not.toHaveBeenCalled();
  });

  it("si se corta, al reintentar no vuelve a subir lo que ya llegó", async () => {
    // El primero se guardó y el segundo también, pero su respuesta se perdió.
    vi.mocked(studiesApi.uploadFile)
      .mockResolvedValueOnce({ ...saved(), duplicate_of: null })
      .mockRejectedValueOnce(apiError(502, "backend_unreachable"));
    await openAndChoose(PDF, PHOTO);
    await userEvent.click(readButton());
    expect(await screen.findByRole("alert")).toBeVisible();

    vi.mocked(studiesApi.getStudy)
      .mockResolvedValueOnce(
        study({ files: [saved(), saved({ id: "archivo-2", original_name: "hoja 2.jpg" })] }),
      )
      .mockResolvedValue(study({ status: "processing" }));
    await userEvent.click(readButton());

    expect(await screen.findByText("Estamos leyendo tu estudio")).toBeVisible();
    expect(studiesApi.uploadFile).toHaveBeenCalledTimes(2);
    expect(studiesApi.createStudy).toHaveBeenCalledTimes(1);
  });

  it("si llegó al máximo de lecturas por día, lo dice y conserva los archivos", async () => {
    vi.mocked(studiesApi.startReading).mockRejectedValue(apiError(429, "ai_daily_limit"));
    await openAndChoose(PDF);
    await userEvent.click(readButton());
    expect(await screen.findByRole("alert")).toHaveTextContent("máximo de lecturas por hoy");
    expect(screen.getByText(/KB, guardado/)).toBeVisible();
  });

  it("avisa si el estudio parece repetido y deja cargarlo igual", async () => {
    vi.mocked(studiesApi.uploadFile).mockResolvedValue({
      ...saved(),
      duplicate_of: { id: "otro", study_date: "2026-06-10", laboratory: "Laboratorio Ejemplo" },
    });
    await openAndChoose(PDF);
    await userEvent.click(readButton());

    const notice = await screen.findByRole("alert");
    expect(notice).toHaveTextContent("Ya tenés uno del 10/06/2026 de Laboratorio Ejemplo.");
    expect(within(notice).getByRole("link", { name: "Ver el que ya está" })).toHaveAttribute(
      "href",
      "/estudios/otro",
    );
    expect(studiesApi.startReading).not.toHaveBeenCalled();
    await userEvent.click(within(notice).getByRole("button", { name: "Cargar igual" }));
    expect(await screen.findByText("Estamos leyendo tu estudio")).toBeVisible();
    expect(studiesApi.uploadFile).toHaveBeenCalledTimes(1);
  });
});

describe("Un estudio en curso", () => {
  it("retoma uno sin terminar: quita un archivo guardado y descarta el estudio", async () => {
    vi.mocked(studiesApi.getStudy).mockResolvedValue(study({ files: [saved()] }));
    const { router } = renderRoute(`/estudios/${ID}`);

    await userEvent.click(await screen.findByRole("button", { name: "Quitar analisis.pdf" }));
    expect(await screen.findByText("Todavía no elegiste archivos")).toBeVisible();
    expect(studiesApi.removeFile).toHaveBeenCalledWith(ID, "archivo-1");

    await userEvent.click(screen.getByRole("button", { name: "Descartar" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    expect(vi.mocked(studiesApi.archiveStudy).mock.calls[0]?.[0]).toBe(ID);
  });

  it("cuando termina la lectura muestra cuántos valores hay y cuántos mirar", async () => {
    vi.mocked(studiesApi.getStudy)
      .mockResolvedValueOnce(study({ status: "processing" }))
      .mockResolvedValue(
        study({
          status: "needs_review",
          results: [
            { id: "1", issues: [] },
            { id: "2", issues: ["illegible"] },
          ],
          warnings: [{ code: "missing_row", name: "Urea" }],
        }),
      );
    vi.mocked(studiesApi.getReadingStatus).mockResolvedValue({
      status: "needs_review",
      error_code: null,
    });
    renderRoute(`/estudios/${ID}`);

    expect(await screen.findByRole("heading", { name: "Ya leímos tu estudio" })).toBeVisible();
    // La fila ilegible, la que falta y la fecha del estudio.
    expect(
      screen.getByText("Encontramos 2 valores. Hay 3 datos para mirar con atención."),
    ).toBeVisible();
  });

  it("explica la demora y avisa si no puede consultar el avance", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.mocked(studiesApi.getReadingStatus).mockRejectedValue(apiError(502, "backend_unreachable"));
    renderRoute(`/estudios/${ID}`);
    expect(await screen.findByText(/No pudimos consultar cómo va la lectura/)).toBeVisible();
    await act(() => vi.advanceTimersByTimeAsync(SLOW_READING_MS));
    expect(screen.getByText(/tardando más de lo habitual/)).toBeVisible();
  });

  it("si la lectura falla, dice por qué y permite volver a leer", async () => {
    vi.mocked(studiesApi.getStudy).mockResolvedValue(
      study({ status: "failed", error_code: "ai_unavailable" }),
    );
    renderRoute(`/estudios/${ID}`);
    expect(
      await screen.findByRole("heading", { name: "No pudimos leer el estudio" }),
    ).toBeVisible();
    expect(screen.getByText(/El servicio de lectura no está respondiendo/)).toBeVisible();

    vi.mocked(studiesApi.getStudy).mockResolvedValue(study({ status: "processing" }));
    await userEvent.click(screen.getByRole("button", { name: "Volver a leer" }));
    expect(await screen.findByText("Estamos leyendo tu estudio")).toBeVisible();
  });

  it("si no es un análisis, ofrece subir otro archivo", async () => {
    vi.mocked(studiesApi.getStudy).mockResolvedValue(
      study({ status: "failed", error_code: "not_a_lab_report" }),
    );
    renderRoute(`/estudios/${ID}`);
    expect(await screen.findByText("No encontramos valores de laboratorio")).toBeVisible();
    expect(screen.getByRole("link", { name: "Subir otro archivo" })).toHaveAttribute(
      "href",
      "/estudios/nuevo",
    );
  });

  it("si el estudio no existe, lo dice", async () => {
    vi.mocked(studiesApi.getStudy).mockRejectedValue(apiError(404, "record_not_found"));
    renderRoute(`/estudios/${ID}`);
    expect(await screen.findByText("No encontramos ese estudio.")).toBeVisible();
  });
});
