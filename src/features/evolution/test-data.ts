import type { EvolutionPoint, EvolutionSeries } from "./types";

/** Datos inventados para los tests. */
export function makePoint(overrides: Partial<EvolutionPoint> = {}): EvolutionPoint {
  return {
    record_id: "estudio-1",
    study_date: "2026-06-10",
    value: 97,
    ref_low: 70,
    ref_high: 100,
    level: "normal",
    change: null,
    change_percent: null,
    ...overrides,
  };
}

export function makeSeries(overrides: Partial<EvolutionSeries> = {}): EvolutionSeries {
  return {
    biomarker_id: "glucosa",
    name: "Glucosa",
    unit: "mg/dL",
    points: [makePoint()],
    hidden: [],
    ...overrides,
  };
}
