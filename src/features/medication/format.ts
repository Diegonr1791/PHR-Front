import { formatStudyDate } from "@/features/studies/format";

import type { MedicationChange, MedicationOverview, VisitRef } from "./types";

export const CHANGE_LABELS: Record<MedicationChange, string> = {
  started: "Empieza",
  increased: "Sube",
  decreased: "Baja",
  changed: "Cambia",
  instructions_changed: "Cambia cómo se toma",
  stopped: "Se suspende",
};

export function countLabel(count: number): string {
  if (count === 0) return "Sin medicamentos";
  return count === 1 ? "1 medicamento" : `${count} medicamentos`;
}

/** "del 15/09/2026 con Dra. Ruiz". */
export function describeVisit({ visit_date, doctor }: VisitRef): string {
  return `del ${formatStudyDate(visit_date)}${doctor ? ` con ${doctor}` : ""}`;
}

/** El resumen que va debajo del título de Mi historia. */
export function summarize({ current, visits }: MedicationOverview): string {
  const latest = visits.at(-1);
  if (!latest) return "Lo que tomás y cómo fue cambiando, en un solo lugar.";
  return `${countLabel(current.length)} en uso. La última visita es del ${formatStudyDate(latest.visit_date)}.`;
}
