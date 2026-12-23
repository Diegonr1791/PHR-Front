import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";

import { Pagination } from "@/components/pagination";
import { ErrorState, LoadingState } from "@/components/page-status";
import { Button } from "@/components/ui/button";
import { DeletedStudiesList, StudiesList } from "@/features/studies/studies-list";
import type { StudySort } from "@/features/studies/api";
import { useStudies } from "@/features/studies/use-studies";
import { getErrorMessage } from "@/lib/api-error";

import { readListParams, sortBy, writeListParams, type ListParams } from "./list-params";

const PAGE_SIZE = 10;

/** La lista de estudios, o la de los eliminados. */
export function StudiesView({ deleted }: { deleted: boolean }) {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const list = readListParams(params);
  const [selected, setSelected] = useState<string[]>([]);
  const studies = useStudies({ deleted, pageSize: PAGE_SIZE, ...list });

  if (!studies.data) {
    return studies.isError ? (
      <ErrorState message={getErrorMessage(studies.error)} onRetry={() => void studies.refetch()} />
    ) : (
      <LoadingState label="Cargando tus estudios…" />
    );
  }

  const { items, total } = studies.data;
  const show = (next: ListParams, replace: boolean) =>
    setParams((current) => writeListParams(current, next), { replace });
  const sorting = {
    sort: list.sort,
    order: list.order,
    onSort: (sort: StudySort) => show(sortBy(list, sort), true),
  };
  const toggle = (id: string) =>
    setSelected((current) =>
      current.includes(id) ? current.filter((one) => one !== id) : [...current, id],
    );

  return (
    <div className="flex flex-col gap-5">
      {deleted ? (
        <div className="flex flex-col gap-1">
          <h2 className="text-2xl font-semibold">Estudios eliminados</h2>
          <p className="text-muted-foreground">
            No aparecen en la lista ni en los gráficos. Al recuperar uno, vuelve como estaba.
          </p>
        </div>
      ) : (
        <div className="flex min-h-11 items-center justify-between gap-4">
          <p className="text-muted-foreground">
            {selected.length === 0
              ? "Marcá dos estudios confirmados para compararlos."
              : selected.length === 1
                ? "Marcá otro estudio para compararlos."
                : "Ya podés comparar los dos estudios."}
          </p>
          <Button
            variant="outline"
            disabled={selected.length !== 2}
            onClick={() => void navigate(`/estudios/comparar?a=${selected[0]}&b=${selected[1]}`)}
          >
            Comparar
          </Button>
        </div>
      )}

      {items.length > 0 ? (
        <>
          {deleted ? (
            <DeletedStudiesList studies={items} sorting={sorting} />
          ) : (
            <StudiesList studies={items} sorting={sorting} selected={selected} onToggle={toggle} />
          )}
          <Pagination
            page={studies.data.page}
            pageSize={PAGE_SIZE}
            total={total}
            loading={studies.isPlaceholderData}
            onPage={(page) => show({ ...list, page }, false)}
          />
        </>
      ) : total > 0 ? (
        // La página quedó vacía, por ejemplo al recuperar el último estudio que tenía.
        <div className="flex flex-col items-start gap-4 rounded-lg border border-border bg-card p-8">
          <p className="text-muted-foreground">No hay más estudios en esta página.</p>
          <Button variant="outline" onClick={() => show({ ...list, page: 1 }, true)}>
            Ir a la primera página
          </Button>
        </div>
      ) : (
        <p className="rounded-lg border border-border bg-card p-8 text-muted-foreground">
          {deleted ? "No hay estudios eliminados." : "No hay estudios."}
        </p>
      )}

      <Button asChild variant="link" className="self-start px-0">
        <Link to={deleted ? "/?ver=estudios" : "/?ver=eliminados"}>
          {deleted ? "Volver a los estudios" : "Ver los estudios eliminados"}
        </Link>
      </Button>
    </div>
  );
}
