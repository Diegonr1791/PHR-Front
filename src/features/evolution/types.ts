import type { Level, Section, StudyRef } from "@/features/studies/types";

/** Un valor en la unidad del gráfico, con la referencia de su propio estudio. */
export type EvolutionPoint = {
  record_id: string;
  study_date: string;
  value: number;
  ref_low: number | null;
  ref_high: number | null;
  level: Level | null;
  /** Respecto del valor anterior, aunque haya quedado fuera del período. */
  change: number | null;
  change_percent: number | null;
};

/** Un valor confirmado que no se puede ubicar en el gráfico. */
export type HiddenValue = {
  record_id: string;
  study_date: string;
  value_printed: string;
  unit_printed: string | null;
  reason: "not_numeric" | "unknown_unit";
};

export type EvolutionSeries = {
  biomarker_id: string;
  name: string;
  unit: string;
  points: EvolutionPoint[];
  hidden: HiddenValue[];
};

export type SectionSummary = {
  section: Section;
  biomarkers_count: number;
  out_of_range_count: number;
};

export type Evolution = {
  section: Section;
  sections: SectionSummary[];
  /** Los estudios que aparecen en `series`, del más viejo al más nuevo. */
  records: StudyRef[];
  series: EvolutionSeries[];
};
