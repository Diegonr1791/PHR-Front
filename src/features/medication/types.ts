/** Un medicamento tal como lo escribió el usuario. La dosis es texto libre: "50 mg". */
export type Medication = { name: string; dose: string; instructions: string | null };

/** `visit_date` es una fecha sola: "2026-09-15". */
export type VisitRef = { id: string; visit_date: string; doctor: string | null };

export type VisitDetail = VisitRef & {
  notes: string | null;
  revision: number;
  medications: Medication[];
};

/** Una fila de la lista de visitas. */
export type VisitRow = VisitRef & { medication_count: number; deleted_at: string | null };

export type VisitPage = { items: VisitRow[]; total: number; page: number; page_size: number };

/** La visita con todo lo que se toma desde ese día, no solo lo que cambió. */
export type VisitInput = {
  visit_date: string;
  doctor: string;
  notes: string;
  medications: Medication[];
};

/** Qué pasó con un medicamento en una visita, comparada con la anterior. */
export type MedicationChange =
  "started" | "increased" | "decreased" | "changed" | "instructions_changed" | "stopped";

/** Sin dosis si esa visita lo suspendió, y sin `change` si sigue igual. */
export type MedicationCell = {
  dose: string | null;
  instructions: string | null;
  change: MedicationChange | null;
};

/** `cells` tiene una por visita, en el mismo orden. Es `null` si en esa visita no se tomaba. */
export type MedicationHistory = { name: string; cells: (MedicationCell | null)[] };

export type MedicationOverview = {
  current: (Medication & { since: string })[];
  /** De la más vieja a la más nueva. */
  visits: VisitRef[];
  history: MedicationHistory[];
};
