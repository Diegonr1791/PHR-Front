import { Link } from "react-router";

import { formatStudyDate } from "./format";
import type { StudyRow, StudyStatus } from "./types";

const STATUS_LABEL: Record<StudyStatus, string> = {
  draft: "Sin terminar",
  processing: "Procesando",
  needs_review: "A revisar",
  confirmed: "Confirmado",
  failed: "No se pudo leer",
};

const uploadedFormat = new Intl.DateTimeFormat("es-AR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

export function StudiesList({ studies }: { studies: StudyRow[] }) {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <table className="w-full text-left [&_td]:px-3 [&_td]:py-2.5 [&_th]:px-3 [&_th]:py-2.5">
        <thead className="bg-surface text-[13px] text-muted-foreground">
          <tr>
            <th scope="col">Estudio</th>
            <th scope="col">Laboratorio</th>
            <th scope="col">Subido</th>
            <th scope="col">Estado</th>
          </tr>
        </thead>
        <tbody>
          {studies.map((study) => (
            <tr key={study.id} className="border-t border-border-subtle">
              <th scope="row" className="font-semibold">
                <Link
                  to={`/estudios/${study.id}${study.status === "needs_review" ? "/revisar" : ""}`}
                  className="rounded-sm text-primary underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
                >
                  {study.study_date ? formatStudyDate(study.study_date) : "Sin fecha"}
                </Link>
              </th>
              <td>{study.laboratory ?? "Sin datos"}</td>
              <td>{uploadedFormat.format(new Date(study.created_at))}</td>
              <td>{STATUS_LABEL[study.status]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
