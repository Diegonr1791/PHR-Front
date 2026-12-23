/** Estado del formulario de una visita. */

import { today } from "@/lib/today";

import type { Medication, MedicationOverview, VisitDetail, VisitInput, VisitRef } from "./types";

/** Lo que el médico decidió sobre un medicamento que ya se tomaba. */
export type Decision = "same" | "changed" | "stopped";
export type Edit = { decision: Decision; dose: string; instructions: string };

/** Un medicamento que se escribe completo: uno nuevo, o los de una visita que se corrige. */
export type OwnRow = { id: number; name: string; dose: string; instructions: string };

export type FormState = {
  date: string;
  doctor: string;
  notes: string;
  // Por medicamento, y no por fila: si cambia la fecha, cambia la lista de la que se parte.
  edits: Record<string, Edit>;
  own: OwnRow[];
  nextId: number;
  touched: boolean;
};

export type FormAction =
  | { type: "field"; changes: Partial<Pick<FormState, "date" | "doctor" | "notes">> }
  | { type: "edit"; medication: Medication; changes: Partial<Edit> }
  | { type: "own"; id: number; changes: Partial<Omit<OwnRow, "id">> }
  | { type: "add" }
  | { type: "remove"; id: number };

/** El mismo medicamento aunque cambien las mayúsculas, los acentos o la puntuación. */
export function medicationKey(name: string): string {
  const plain = name
    .normalize("NFKD")
    .replace(/\p{Mark}/gu, "")
    .toLowerCase();
  const key = plain.replaceAll(".", "").replace(/[^a-z0-9]+/g, " ");
  return key.trim() || plain.trim();
}

export function startNew(isFirst: boolean): FormState {
  return {
    date: today(),
    doctor: "",
    notes: "",
    edits: {},
    own: isFirst ? [{ id: 0, name: "", dose: "", instructions: "" }] : [],
    nextId: 1,
    touched: false,
  };
}

export function startCorrection(visit: VisitDetail): FormState {
  return {
    date: visit.visit_date,
    doctor: visit.doctor ?? "",
    notes: visit.notes ?? "",
    edits: {},
    own: visit.medications.map((medication, id) => ({
      id,
      ...medication,
      instructions: medication.instructions ?? "",
    })),
    nextId: visit.medications.length,
    touched: false,
  };
}

export function formReducer(state: FormState, action: FormAction): FormState {
  const next = { ...state, touched: true };
  switch (action.type) {
    case "field":
      return { ...next, ...action.changes };
    case "edit": {
      const { medication, changes } = action;
      const edit = { ...editOf(state, medication), ...changes };
      return { ...next, edits: { ...state.edits, [medicationKey(medication.name)]: edit } };
    }
    case "own":
      return {
        ...next,
        own: state.own.map((row) => (row.id === action.id ? { ...row, ...action.changes } : row)),
      };
    case "add":
      return {
        ...next,
        own: [...state.own, { id: state.nextId, name: "", dose: "", instructions: "" }],
        nextId: state.nextId + 1,
      };
    case "remove":
      return { ...next, own: state.own.filter((row) => row.id !== action.id) };
  }
}

/** Lo elegido para un medicamento. Mientras no se toque, sigue igual. */
export function editOf(state: FormState, { name, dose, instructions }: Medication): Edit {
  return (
    state.edits[medicationKey(name)] ?? {
      decision: "same",
      dose,
      instructions: instructions ?? "",
    }
  );
}

export type Base = { visit: VisitRef | null; isLatest: boolean; medications: Medication[] };

/** La lista de la que parte una visita: la de la última visita hasta esa fecha. */
export function baseFor({ visits, history }: MedicationOverview, date: string): Base {
  const index = date
    ? visits.findLastIndex((visit) => visit.visit_date <= date)
    : visits.length - 1;
  const medications = history.flatMap(({ name, cells }) => {
    const cell = cells[index];
    return cell?.dose ? [{ name, dose: cell.dose, instructions: cell.instructions }] : [];
  });
  return { visit: visits[index] ?? null, isLatest: index === visits.length - 1, medications };
}

export type RowErrors = { name?: string; dose?: string };
export type FormErrors = {
  date?: string;
  list?: string;
  edits: Record<string, string>;
  own: Record<number, RowErrors>;
};

const DOSE_REQUIRED = "Falta la dosis.";

export function validate(state: FormState, base: Medication[]): FormErrors | null {
  const errors: FormErrors = { edits: {}, own: {} };
  if (!state.date) errors.date = "Falta la fecha de la visita.";
  else if (state.date > today()) errors.date = "La fecha no puede ser posterior a hoy.";

  const used = new Set<string>();
  for (const medication of base) {
    const key = medicationKey(medication.name);
    const { decision, dose } = editOf(state, medication);
    if (decision !== "stopped") used.add(key);
    if (decision === "changed" && !dose.trim()) errors.edits[key] = DOSE_REQUIRED;
  }
  for (const row of state.own) {
    const key = medicationKey(row.name);
    const found: RowErrors = {};
    if (!key) found.name = "Falta el nombre.";
    else if (used.has(key)) found.name = "Ya está en la lista.";
    if (!row.dose.trim()) found.dose = DOSE_REQUIRED;
    if (found.name || found.dose) errors.own[row.id] = found;
    used.add(key);
  }
  if (base.length === 0 && state.own.length === 0) errors.list = "Agregá al menos un medicamento.";

  const clean =
    !errors.date &&
    !errors.list &&
    Object.keys(errors.edits).length === 0 &&
    Object.keys(errors.own).length === 0;
  return clean ? null : errors;
}

export function toInput(state: FormState, base: Medication[]): VisitInput {
  const kept = base.flatMap((medication) => {
    const { decision, dose, instructions } = editOf(state, medication);
    if (decision === "stopped") return [];
    return [decision === "changed" ? { name: medication.name, dose, instructions } : medication];
  });
  const own = state.own.map(({ name, dose, instructions }) => ({ name, dose, instructions }));
  return {
    visit_date: state.date,
    doctor: state.doctor,
    notes: state.notes,
    medications: [...kept, ...own],
  };
}

/** "En esta visita: 1 cambia, 1 nuevo, 3 siguen igual." */
export function summaryOf(state: FormState, base: Medication[]): string {
  const count = (decision: Decision) =>
    base.filter((medication) => editOf(state, medication).decision === decision).length;
  const parts = [
    plural(count("changed"), "cambia", "cambian"),
    plural(count("stopped"), "se suspende", "se suspenden"),
    plural(state.own.length, "nuevo", "nuevos"),
    plural(count("same"), "sigue igual", "siguen igual"),
  ].filter(Boolean);
  return parts.length > 0 ? `En esta visita: ${parts.join(", ")}.` : "";
}

function plural(count: number, one: string, many: string): string {
  return count === 0 ? "" : `${count} ${count === 1 ? one : many}`;
}
