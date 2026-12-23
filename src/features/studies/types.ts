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

export type StudyResult = { id: string; issues: string[] };

export type StudyWarning = { code: string; name: string | null };

export type StudyDetail = StudyRef & {
  status: StudyStatus;
  error_code: string | null;
  files: StudyFile[];
  results: StudyResult[];
  warnings: StudyWarning[];
};

export type StudyRow = StudyRef & { status: StudyStatus; created_at: string };

export type StudyPage = { items: StudyRow[]; total: number; page: number; page_size: number };

export type ReadingStatus = { status: StudyStatus; error_code: string | null };
