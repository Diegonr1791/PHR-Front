import { useState } from "react";
import { Link, useNavigate } from "react-router";

import { ErrorState, LoadingState } from "@/components/page-status";
import { Button } from "@/components/ui/button";
import { DeletedStudiesList, StudiesList } from "@/features/studies/studies-list";
import { STUDIES_PAGE_SIZE } from "@/features/studies/api";
import { useStudies } from "@/features/studies/use-studies";
import { getErrorMessage } from "@/lib/api-error";

/** La lista de estudios, o la de los eliminados. */
export function StudiesView({ deleted }: { deleted: boolean }) {
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const studies = useStudies({ deleted, page });

  if (!studies.data) {
    return studies.isError ? (
      <ErrorState message={getErrorMessage(studies.error)} onRetry={() => void studies.refetch()} />
    ) : (
      <LoadingState label="Cargando tus estudios…" />
    );
  }

  const { items, total } = studies.data;
  const pages = Math.max(1, Math.ceil(total / STUDIES_PAGE_SIZE));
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

      {items.length === 0 ? (
        <p className="rounded-lg border border-border bg-card p-8 text-muted-foreground">
          {page > 1
            ? "No hay más estudios en esta página."
            : deleted
              ? "No hay estudios eliminados."
              : "No hay estudios."}
        </p>
      ) : deleted ? (
        <DeletedStudiesList studies={items} />
      ) : (
        <StudiesList studies={items} selected={selected} onToggle={toggle} />
      )}

      <div className="flex items-center justify-between gap-4">
        <Button asChild variant="link" className="px-0">
          <Link to={deleted ? "/?ver=estudios" : "/?ver=eliminados"}>
            {deleted ? "Volver a los estudios" : "Ver los estudios eliminados"}
          </Link>
        </Button>
        {(pages > 1 || page > 1) && (
          <nav aria-label="Páginas" className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            >
              Anterior
            </Button>
            <span className="text-sm text-muted-foreground">
              Página {page} de {pages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= pages}
              onClick={() => setPage(page + 1)}
            >
              Siguiente
            </Button>
          </nav>
        )}
      </div>
    </div>
  );
}
