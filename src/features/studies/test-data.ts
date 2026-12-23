import type { StudyDetail, StudyResult, StudyRow } from "./types";

/** Datos inventados para los tests. */
export function makeStudy(overrides: Partial<StudyDetail> = {}): StudyDetail {
  return {
    id: "estudio-1",
    status: "draft",
    study_date: null,
    laboratory: null,
    notes: null,
    revision: 1,
    error_code: null,
    files: [],
    results: [],
    warnings: [],
    similar_record: null,
    ...overrides,
  };
}

export function makeResult(overrides: Partial<StudyResult> = {}): StudyResult {
  return {
    id: "fila-1",
    biomarker_id: "glucosa",
    name_printed: "GLUCEMIA",
    value_printed: "97",
    unit_printed: "mg/dL",
    reference_printed: "70 a 100",
    value_numeric: 97,
    ref_low: 70,
    ref_high: 100,
    level: "normal",
    issues: [],
    ...overrides,
  };
}

export function makeRow(overrides: Partial<StudyRow> = {}): StudyRow {
  return {
    id: "estudio-1",
    status: "confirmed",
    study_date: "2026-06-10",
    laboratory: "Laboratorio Ejemplo",
    out_of_range_count: 0,
    created_at: "2026-12-23T15:00:00Z",
    deleted_at: null,
    ...overrides,
  };
}
