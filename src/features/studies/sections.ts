import type { Section } from "./types";

/** Secciones de un informe, en el orden en que se muestran. */
export const SECTIONS: { id: Section; title: string }[] = [
  { id: "clinical_chemistry", title: "Química clínica" },
  { id: "hematology", title: "Hemograma" },
  { id: "hemostasis", title: "Hemostasia" },
  { id: "viral_markers", title: "Marcadores virales" },
  { id: "immunology", title: "Inmunología" },
];
