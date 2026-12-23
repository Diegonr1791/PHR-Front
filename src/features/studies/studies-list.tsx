import { Link } from "react-router";

import { SortHeader, type SortOrder } from "@/components/sort-header";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api-error";

import type { StudySort } from "./api";
import { formatStudyDate } from "./format";
import type { StudyRow, StudyStatus } from "./types";
import { useRestoreStudy } from "./use-studies";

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

const TABLE = "w-full text-left [&_td]:px-3 [&_td]:py-2.5 [&_th]:px-3 [&_th]:py-2.5";

function dateLabel({ study_date }: StudyRow): string {
  return study_date ? formatStudyDate(study_date) : "Sin fecha";
}

type Sorting = { sort: StudySort; order: SortOrder; onSort: (sort: StudySort) => void };

const COLUMNS: { sort: StudySort; label: string }[] = [
  { sort: "study_date", label: "Fecha" },
  { sort: "laboratory", label: "Laboratorio" },
  { sort: "out_of_range_count", label: "Fuera de referencia" },
  { sort: "created_at", label: "Subido" },
  { sort: "status", label: "Estado" },
];
const DELETED_COLUMNS: typeof COLUMNS = [
  { sort: "study_date", label: "Fecha" },
  { sort: "laboratory", label: "Laboratorio" },
  { sort: "created_at", label: "Subido" },
  { sort: "deleted_at", label: "Eliminado" },
];

function SortHeaders({ columns, sorting }: { columns: typeof COLUMNS; sorting: Sorting }) {
  return columns.map(({ sort, label }) => (
    <SortHeader
      key={sort}
      label={label}
      order={sort === sorting.sort ? sorting.order : null}
      onSort={() => sorting.onSort(sort)}
    />
  ));
}

type StudiesListProps = {
  studies: StudyRow[];
  sorting: Sorting;
  /** Los elegidos para comparar. Como mucho son dos. */
  selected: string[];
  onToggle: (id: string) => void;
};

export function StudiesList({ studies, sorting, selected, onToggle }: StudiesListProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <table className={TABLE}>
        <thead className="bg-surface text-[13px] text-muted-foreground">
          <tr>
            <th scope="col" className="font-semibold">
              Comparar
            </th>
            <SortHeaders columns={COLUMNS} sorting={sorting} />
          </tr>
        </thead>
        <tbody>
          {studies.map((study) => (
            <tr key={study.id} className="border-t border-border-subtle">
              <td>
                {study.status === "confirmed" && (
                  <input
                    type="checkbox"
                    aria-label={`Comparar el estudio del ${dateLabel(study)}`}
                    className="block size-[18px] accent-primary"
                    checked={selected.includes(study.id)}
                    disabled={selected.length === 2 && !selected.includes(study.id)}
                    onChange={() => onToggle(study.id)}
                  />
                )}
              </td>
              <th scope="row" className="font-semibold">
                <Link
                  to={`/estudios/${study.id}${study.status === "needs_review" ? "/revisar" : ""}`}
                  className="rounded-sm text-primary underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
                >
                  {dateLabel(study)}
                </Link>
              </th>
              <td>{study.laboratory ?? "Sin datos"}</td>
              <td>{study.out_of_range_count ?? "Sin confirmar"}</td>
              <td>{uploadedFormat.format(new Date(study.created_at))}</td>
              <td>{STATUS_LABEL[study.status]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function DeletedStudiesList({
  studies,
  sorting,
}: {
  studies: StudyRow[];
  sorting: Sorting;
}) {
  const restore = useRestoreStudy();

  return (
    <>
      {restore.error && (
        <p role="alert" className="text-destructive">
          {getErrorMessage(restore.error)}
        </p>
      )}
      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <table className={TABLE}>
          <thead className="bg-surface text-[13px] text-muted-foreground">
            <tr>
              <SortHeaders columns={DELETED_COLUMNS} sorting={sorting} />
              <th scope="col">
                <span className="sr-only">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {studies.map((study) => (
              <tr key={study.id} className="border-t border-border-subtle">
                <th scope="row" className="font-semibold">
                  {dateLabel(study)}
                </th>
                <td>{study.laboratory ?? "Sin datos"}</td>
                <td>{uploadedFormat.format(new Date(study.created_at))}</td>
                <td>{study.deleted_at && uploadedFormat.format(new Date(study.deleted_at))}</td>
                <td className="text-right">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={restore.isPending}
                    onClick={() => restore.mutate(study.id)}
                  >
                    Recuperar <span className="sr-only">el estudio del {dateLabel(study)}</span>
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
