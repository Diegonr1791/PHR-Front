export type StudyStatus = "draft" | "processing" | "needs_review" | "confirmed" | "failed";

export type StudyFile = {
  id: string;
  position: number;
  original_name: string;
  content_type: string;
  size_bytes: number;
  created_at: string;
};

/** Otro estudio mencionado en una respuesta. `study_date` es una fecha sola: "2026-06-10". */
export type StudyRef = { id: string; study_date: string | null; laboratory: string | null };

export type UploadedFile = StudyFile & { duplicate_of: StudyRef | null };

export type Level = "low" | "normal" | "high";

export type Section =
  "clinical_chemistry" | "hematology" | "hemostasis" | "viral_markers" | "immunology";

/** Un análisis del catálogo: del general o propio del usuario. */
export type Biomarker = {
  id: string;
  name: string;
  section: Section;
  canonical_unit: string;
  is_own: boolean;
};

export type NewBiomarker = Pick<Biomarker, "name" | "section" | "canonical_unit">;

/** Un valor tal como está impreso (`*_printed`) y lo que el servidor interpretó en números. */
export type ResultValues = {
  biomarker_id: string | null;
  name_printed: string;
  value_printed: string;
  unit_printed: string | null;
  reference_printed: string | null;
  value_numeric: number | null;
  ref_low: number | null;
  ref_high: number | null;
};

export type StudyResult = ResultValues & { id: string; level: Level | null; issues: string[] };

export type StudyWarning = { code: string; name: string | null };

export type StudyDetail = StudyRef & {
  status: StudyStatus;
  notes: string | null;
  /** Cambia con cada guardado: así se detecta que otra pestaña guardó antes. */
  revision: number;
  error_code: string | null;
  files: StudyFile[];
  results: StudyResult[];
  warnings: StudyWarning[];
  /** Otro estudio con la misma fecha y laboratorio. */
  similar_record: StudyRef | null;
};

/** La revisión completa: una fila guardada que no viene en `results` se da de baja. */
export type StudyReview = {
  revision: number;
  study_date: string | null;
  laboratory: string | null;
  notes: string | null;
  results: (ResultValues & { id: string | null })[];
};

export type StudyRow = StudyRef & {
  status: StudyStatus;
  /** `null` si todavía no se confirmaron los valores. */
  out_of_range_count: number | null;
  created_at: string;
  deleted_at: string | null;
};

export type StudyPage = { items: StudyRow[]; total: number; page: number; page_size: number };

export type ReadingStatus = { status: StudyStatus; error_code: string | null };
