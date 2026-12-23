import { Link, useLocation } from "react-router";

import { PageHeader } from "@/components/page-header";
import { ErrorState, LoadingState } from "@/components/page-status";
import { SuccessMessage } from "@/components/success-message";
import { Button } from "@/components/ui/button";
import { STUDY_SAVED } from "@/features/studies/review-page";
import { StudiesList } from "@/features/studies/studies-list";
import { useStudies } from "@/features/studies/use-studies";
import { getErrorMessage } from "@/lib/api-error";

export function HistoryPage() {
  const studies = useStudies();
  const items = studies.data?.items;
  const { state } = useLocation();

  return (
    <>
      <div className="flex items-end justify-between gap-6">
        <PageHeader
          title="Mi historia"
          description="Tus estudios y datos de salud, en un solo lugar."
        />
        {items && items.length > 0 && (
          <Button asChild>
            <Link to="/estudios/nuevo">Subir estudio</Link>
          </Button>
        )}
      </div>
      {state === STUDY_SAVED && <SuccessMessage>Guardamos el estudio.</SuccessMessage>}
      {items ? (
        items.length > 0 ? (
          <StudiesList studies={items} />
        ) : (
          <EmptyHistory />
        )
      ) : studies.isError ? (
        <ErrorState
          message={getErrorMessage(studies.error)}
          onRetry={() => void studies.refetch()}
        />
      ) : (
        <LoadingState label="Cargando tus estudios…" />
      )}
    </>
  );
}

function EmptyHistory() {
  return (
    <section className="flex flex-col items-start gap-5 rounded-lg border border-border bg-card p-8">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-xl font-semibold">Todavía no hay estudios cargados</h2>
        <p className="text-muted-foreground">Subí tu primer análisis de laboratorio.</p>
      </div>
      <Button asChild>
        <Link to="/estudios/nuevo">Subir mi primer estudio</Link>
      </Button>
    </section>
  );
}
