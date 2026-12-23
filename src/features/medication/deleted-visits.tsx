import { Link, useSearchParams } from "react-router";

import { ErrorState, LoadingState } from "@/components/page-status";
import { Pagination } from "@/components/pagination";
import { Button } from "@/components/ui/button";
import { formatStudyDate } from "@/features/studies/format";
import { getErrorMessage } from "@/lib/api-error";

import { countLabel } from "./format";
import { MEDICATION_URL } from "./routes";
import type { VisitRow } from "./types";
import { useDeletedVisits, useRestoreVisit } from "./use-medication";

const PAGE_SIZE = 10;
const TABLE =
  "w-full table-fixed text-left [&_td]:px-4 [&_td]:py-3 [&_td]:break-words [&_th]:px-4 [&_th]:py-3";
const dateFormat = new Intl.DateTimeFormat("es-AR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

/** Las visitas eliminadas, para recuperarlas. */
export function DeletedVisits() {
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, Math.trunc(Number(params.get("pagina"))) || 1);
  const visits = useDeletedVisits(page, PAGE_SIZE);
  const restore = useRestoreVisit();
  const goTo = (next: number) =>
    setParams((current) => {
      current.set("pagina", String(next));
      return current;
    });

  if (!visits.data) {
    return visits.isError ? (
      <ErrorState message={getErrorMessage(visits.error)} onRetry={() => void visits.refetch()} />
    ) : (
      <LoadingState label="Cargando las visitas…" />
    );
  }

  const { items, total } = visits.data;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-semibold">Visitas eliminadas</h2>
        <p className="text-muted-foreground">
          No cuentan para tu medicación. Al recuperar una, vuelve como estaba.
        </p>
      </div>
      {restore.error && (
        <p role="alert" className="text-destructive">
          {getErrorMessage(restore.error)}
        </p>
      )}
      {items.length > 0 ? (
        <>
          <DeletedTable
            visits={items}
            disabled={restore.isPending}
            onRestore={(id) => restore.mutate(id)}
          />
          <Pagination
            page={visits.data.page}
            pageSize={PAGE_SIZE}
            total={total}
            loading={visits.isPlaceholderData}
            onPage={goTo}
          />
        </>
      ) : total > 0 ? (
        // La página quedó vacía, por ejemplo al recuperar la última visita que tenía.
        <div className="flex flex-col items-start gap-4 rounded-lg border border-border bg-card p-8">
          <p className="text-muted-foreground">No hay más visitas en esta página.</p>
          <Button variant="outline" onClick={() => goTo(1)}>
            Ir a la primera página
          </Button>
        </div>
      ) : (
        <p className="rounded-lg border border-border bg-card p-8 text-muted-foreground">
          No hay visitas eliminadas.
        </p>
      )}
      <Button asChild variant="link" className="self-start px-0">
        <Link to={MEDICATION_URL}>Volver a Medicación</Link>
      </Button>
    </div>
  );
}

function DeletedTable({
  visits,
  disabled,
  onRestore,
}: {
  visits: VisitRow[];
  disabled: boolean;
  onRestore: (id: string) => void;
}) {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-card">
      <table className={TABLE}>
        <thead className="bg-surface text-sm text-muted-foreground">
          <tr>
            <th scope="col">Visita</th>
            <th scope="col">Médico</th>
            <th scope="col">Medicación</th>
            <th scope="col">Eliminada</th>
            <th scope="col">
              <span className="sr-only">Acciones</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {visits.map(({ id, visit_date, doctor, medication_count, deleted_at }) => (
            <tr key={id} className="border-t border-border-subtle">
              <th scope="row" className="font-semibold">
                {formatStudyDate(visit_date)}
              </th>
              <td>{doctor ?? "Sin datos"}</td>
              <td>{countLabel(medication_count)}</td>
              <td>{deleted_at && dateFormat.format(new Date(deleted_at))}</td>
              <td className="text-right">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={disabled}
                  onClick={() => onRestore(id)}
                >
                  Recuperar{" "}
                  <span className="sr-only">la visita del {formatStudyDate(visit_date)}</span>
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
