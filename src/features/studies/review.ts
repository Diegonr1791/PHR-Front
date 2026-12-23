import {
  detectDecimalMark,
  formatNumber,
  hasTwoReadings,
  parseReference,
  parseValue,
  type ReferenceRange,
} from "./lab-values";
import { SECTIONS } from "./sections";
import type { Biomarker, Section, StudyDetail, StudyResult, StudyReview } from "./types";

/** Estado de la pantalla de revisión, sin nada de React. Nada se guarda hasta confirmar. */

export type Group = Section | "other";

export const GROUPS: { id: Group; title: string }[] = [
  ...SECTIONS,
  { id: "other", title: "Otros valores" },
];

export type ReviewRow = {
  key: string;
  /** La fila guardada, o `null` si la agregó el usuario. */
  saved: StudyResult | null;
  /** Dónde se muestra. No cambia al elegir otro análisis, para que la fila no salte de lugar. */
  group: Group;
  biomarkerId: string | null;
  name: string;
  value: string;
  unit: string;
  reference: string;
  numeric: number | null;
  low: number | null;
  high: number | null;
  /** Dudas que el usuario todavía no resolvió. */
  issues: string[];
  removed: boolean;
};

type EditableFields = Partial<Pick<ReviewRow, "value" | "unit" | "reference">>;

export type ReviewState = {
  revision: number;
  date: string;
  laboratory: string;
  notes: string;
  rows: ReviewRow[];
  /** Análisis que figuran en el PDF y la IA no devolvió. */
  missing: string[];
  decimalMark: ReturnType<typeof detectDecimalMark>;
  touched: boolean;
};

export type ReviewAction =
  | { type: "field"; changes: Partial<Pick<ReviewState, "date" | "laboratory" | "notes">> }
  | { type: "edit"; key: string; changes: EditableFields }
  | { type: "assign"; key: string; biomarker: Biomarker | null }
  | { type: "accept"; key: string }
  | { type: "remove" | "restore"; key: string }
  | { type: "add"; missing?: string; biomarker?: Biomarker | null }
  | { type: "dismiss"; missing: string };

export function startReview(study: StudyDetail, catalog: Biomarker[]): ReviewState {
  const sections = new Map(catalog.map(({ id, section }) => [id, section]));
  const decimalMark = detectDecimalMark(
    study.results.flatMap((result) => [result.value_printed, result.reference_printed]),
  );
  const rows = study.results.map((result): ReviewRow => ({
    key: result.id,
    saved: result,
    group: sections.get(result.biomarker_id ?? "") ?? "other",
    biomarkerId: result.biomarker_id,
    name: result.name_printed,
    value: result.value_printed,
    unit: result.unit_printed ?? "",
    reference: result.reference_printed ?? "",
    numeric: result.value_numeric,
    ...savedRange(result, decimalMark),
    // Los repetidos se controlan en vivo: ver `isRepeated`.
    issues: result.issues.filter((issue) => issue !== "duplicate_biomarker"),
    removed: false,
  }));
  return {
    revision: study.revision,
    date: study.study_date ?? "",
    laboratory: study.laboratory ?? "",
    notes: study.notes ?? "",
    rows: rows.length > 0 ? rows : [newRow(null, "")],
    missing: study.warnings.flatMap(({ code, name }) =>
      code === "missing_row" && name ? [name] : [],
    ),
    decimalMark,
    touched: false,
  };
}

function newRow(biomarker: Biomarker | null, name: string): ReviewRow {
  return {
    key: crypto.randomUUID(),
    saved: null,
    group: biomarker?.section ?? "other",
    biomarkerId: biomarker?.id ?? null,
    name: biomarker?.name ?? name,
    value: "",
    unit: biomarker?.canonical_unit ?? "",
    reference: "",
    numeric: null,
    low: null,
    high: null,
    issues: name && !biomarker ? ["unknown_biomarker"] : [],
    removed: false,
  };
}

/** Si el servidor no pudo interpretar la referencia, se vuelve a intentar con las reglas actuales. */
function savedRange(saved: StudyResult, mark: ReviewState["decimalMark"]): ReferenceRange {
  const { ref_low: low, ref_high: high } = saved;
  if (low !== null || high !== null) return { low, high };
  return parseReference(saved.reference_printed ?? "", saved.unit_printed ?? "", mark);
}

/** Lo que no se tocó conserva los números del servidor. Lo demás se vuelve a interpretar. */
function edit(row: ReviewRow, changes: EditableFields, mark: ReviewState["decimalMark"]) {
  const next = { ...row, ...changes };
  const { saved } = row;
  next.numeric =
    saved && next.value === saved.value_printed
      ? saved.value_numeric
      : parseValue(next.value, mark);
  const sameReference =
    saved &&
    next.reference === (saved.reference_printed ?? "") &&
    next.unit === (saved.unit_printed ?? "");
  const range = sameReference
    ? savedRange(saved, mark)
    : parseReference(next.reference, next.unit, mark);
  return { ...next, ...range };
}

function assign(row: ReviewRow, biomarker: Biomarker | null): ReviewRow {
  return {
    ...row,
    biomarkerId: biomarker?.id ?? null,
    // En una fila agregada a mano no hay un nombre impreso: vale el del catálogo.
    name: row.saved ? row.name : (biomarker?.name ?? ""),
    unit: row.saved || row.unit ? row.unit : (biomarker?.canonical_unit ?? ""),
    issues: row.issues.filter((issue) => issue !== "unknown_biomarker"),
  };
}

export function reviewReducer(state: ReviewState, action: ReviewAction): ReviewState {
  const updateRow = (key: string, update: (row: ReviewRow) => ReviewRow): ReviewState => ({
    ...state,
    touched: true,
    rows: state.rows.map((row) => (row.key === key ? update(row) : row)),
  });

  switch (action.type) {
    case "field":
      return { ...state, ...action.changes, touched: true };
    case "edit":
      return updateRow(action.key, (row) => edit(row, action.changes, state.decimalMark));
    case "assign":
      return updateRow(action.key, (row) => assign(row, action.biomarker));
    case "accept":
      return updateRow(action.key, (row) => ({ ...row, issues: [] }));
    case "remove":
      return updateRow(action.key, (row) => ({ ...row, removed: true }));
    case "restore":
      return updateRow(action.key, (row) => ({ ...row, removed: false }));
    case "add":
      return {
        ...state,
        touched: true,
        rows: [...state.rows, newRow(action.biomarker ?? null, action.missing ?? "")],
        missing: state.missing.filter((name) => name !== action.missing),
      };
    case "dismiss":
      return {
        ...state,
        touched: true,
        missing: state.missing.filter((name) => name !== action.missing),
      };
  }
}

/** Análisis que están en más de una fila: el servidor acepta uno solo por estudio. */
export function repeatedBiomarkers(rows: ReviewRow[]): Set<string> {
  const seen = new Set<string>();
  const repeated = new Set<string>();
  for (const { biomarkerId, removed } of rows) {
    if (!biomarkerId || removed) continue;
    if (seen.has(biomarkerId)) repeated.add(biomarkerId);
    seen.add(biomarkerId);
  }
  return repeated;
}

const ISSUE_TEXT: Record<string, string> = {
  unknown_biomarker:
    "No lo reconocimos. Elegí a qué análisis corresponde o dejalo así: se guarda, pero no aparece en los gráficos.",
  unusual_unit: "La unidad no es la habitual para este análisis. Fijate si está bien.",
  value_not_in_text: "No encontramos este valor en el texto del PDF. Comparalo con el original.",
};

export type RowProblems = {
  /** Hay que corregirlo: no alcanza con aceptarlo. */
  required: string[];
  /** Dudas que se resuelven con "Es correcto". */
  doubts: string[];
};

export function rowProblems(row: ReviewRow, repeated: boolean): RowProblems {
  const required = [];
  if (!row.name) required.push("Elegí el análisis.");
  if (!row.value.trim()) required.push("Falta el valor. Copialo del original.");
  if (repeated)
    required.push("Está más de una vez. Quitá la fila que sobra o elegí otro análisis.");
  const doubts = row.issues.map((issue) =>
    issue === "ambiguous_number"
      ? `El número se puede leer de dos maneras.${row.numeric === null ? "" : ` Lo tomamos como ${formatNumber(row.numeric)}.`}`
      : (ISSUE_TEXT[issue] ?? "Comparalo con el original."),
  );
  return { required, doubts };
}

/** Cómo se interpretó un valor que escribió el usuario, si no es evidente. */
export function valueNote(row: ReviewRow): string | null {
  if (!row.value.trim() || row.value === row.saved?.value_printed) return null;
  if (row.numeric === null) return "No es un número: se guarda, pero no aparece en los gráficos.";
  return hasTwoReadings(row.value) ? `Lo tomamos como ${formatNumber(row.numeric)}.` : null;
}

export type RowLevel = { label: string; outOfRange: boolean };

export function rowLevel({ value, numeric, reference, low, high }: ReviewRow): RowLevel {
  if (!value.trim()) return { label: "Falta", outOfRange: false };
  if (!reference.trim()) return { label: "Sin referencia", outOfRange: false };
  // No es un número, o la referencia trae varios rangos (por sexo o edad).
  if (numeric === null || (low === null && high === null))
    return { label: "Sin clasificar", outOfRange: false };
  if (low !== null && numeric < low) return { label: "Bajo", outOfRange: true };
  if (high !== null && numeric > high) return { label: "Alto", outOfRange: true };
  return { label: "Normal", outOfRange: false };
}

export function countPending(state: ReviewState): number {
  const repeated = repeatedBiomarkers(state.rows);
  const rows = state.rows.filter((row) => {
    if (row.removed) return false;
    const { required, doubts } = rowProblems(row, repeated.has(row.biomarkerId ?? ""));
    return required.length + doubts.length > 0;
  });
  return rows.length + state.missing.length + (state.date ? 0 : 1);
}

export function toRequest(state: ReviewState): StudyReview {
  return {
    revision: state.revision,
    study_date: state.date || null,
    laboratory: state.laboratory,
    notes: state.notes,
    results: state.rows
      .filter((row) => !row.removed)
      .map((row) => ({
        id: row.saved?.id ?? null,
        biomarker_id: row.biomarkerId,
        name_printed: row.name,
        value_printed: row.value,
        unit_printed: row.unit,
        reference_printed: row.reference,
        value_numeric: row.numeric,
        ref_low: row.low,
        ref_high: row.high,
      })),
  };
}
