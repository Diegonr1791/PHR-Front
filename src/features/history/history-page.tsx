import { Link, useLocation, useSearchParams } from "react-router";

import { PageHeader } from "@/components/page-header";
import { ErrorState, LoadingState } from "@/components/page-status";
import { SuccessMessage } from "@/components/success-message";
import { Button } from "@/components/ui/button";
import { EvolutionView } from "@/features/evolution/evolution-view";
import type { StudiesQuery } from "@/features/studies/api";
import { STUDY_DELETED } from "@/features/studies/confirmed-study";
import { formatStudyDate } from "@/features/studies/format";
import { STUDY_SAVED } from "@/features/studies/review-page";
import type { StudyPage } from "@/features/studies/types";
import { useStudies } from "@/features/studies/use-studies";
import { getErrorMessage } from "@/lib/api-error";

import { HistoryTabs } from "./history-tabs";
import { MedicationTab } from "./medication-tab";
import { StudiesView } from "./studies-view";

// Para el resumen y para avisar qué falta confirmar alcanza con los más nuevos.
const LATEST: StudiesQuery = {
  deleted: false,
  page: 1,
  pageSize: 100,
  sort: "study_date",
  order: "desc",
};

/** La pantalla principal: los gráficos, la lista de estudios y la medicación. */
export function HistoryPage() {
  const [params] = useSearchParams();
  const view = params.get("ver");
  if (view === "medicacion") return <MedicationTab key="active" deleted={false} />;
  if (view === "visitas-eliminadas") return <MedicationTab key="deleted" deleted />;
  return <StudiesTabs view={view} />;
}

function StudiesTabs({ view }: { view: string | null }) {
  const studies = useStudies(LATEST);
  const { state } = useLocation();
  const { data } = studies;

  if (!data) {
    return studies.isError ? (
      <>
        <PageHeader title="Mi historia" />
        <ErrorState
          message={getErrorMessage(studies.error)}
          onRetry={() => void studies.refetch()}
        />
      </>
    ) : (
      <LoadingState label="Cargando tu historia…" />
    );
  }

  const hasConfirmed = data.items.some((study) => study.status === "confirmed");
  // Sin nada confirmado no hay gráficos: se abre la lista, donde está lo que falta revisar.
  const showEvolution = view === "evolucion" || (view === null && hasConfirmed);

  return (
    <>
      <div className="flex items-end justify-between gap-6">
        <PageHeader title="Mi historia" description={summary(data)} />
        {data.total > 0 && (
          <Button asChild>
            <Link to="/estudios/nuevo">Subir estudio</Link>
          </Button>
        )}
      </div>
      {state === STUDY_SAVED && <SuccessMessage>Guardamos el estudio.</SuccessMessage>}
      {state === STUDY_DELETED && (
        <SuccessMessage>
          Eliminamos el estudio. Podés recuperarlo desde los estudios eliminados.
        </SuccessMessage>
      )}
      {view === "eliminados" ? (
        <StudiesView key="deleted" deleted />
      ) : data.total === 0 ? (
        <>
          <HistoryTabs value={view === "evolucion" ? "evolucion" : "estudios"} />
          <EmptyHistory />
        </>
      ) : (
        <>
          <div className="flex items-center gap-5">
            <HistoryTabs value={showEvolution ? "evolucion" : "estudios"} />
            {showEvolution && <PendingNotice studies={data} />}
          </div>
          {!showEvolution ? (
            <StudiesView key="active" deleted={false} />
          ) : hasConfirmed ? (
            <EvolutionView />
          ) : (
            <p className="rounded-lg border border-border bg-card p-8 text-muted-foreground">
              Los gráficos aparecen cuando confirmás tu primer estudio, y la variación, a partir del
              segundo.
            </p>
          )}
        </>
      )}
    </>
  );
}

function summary({ items, total }: StudyPage): string {
  if (total === 0) return "Tus estudios y datos de salud, en un solo lugar.";
  const count = total === 1 ? "1 estudio." : `${total} estudios.`;
  // Vienen del más nuevo al más viejo, con los que no tienen fecha adelante.
  const latest = items.find((study) => study.study_date)?.study_date;
  return latest ? `${count} El último es del ${formatStudyDate(latest)}.` : count;
}

/** Lo que falta confirmar no está en los gráficos: conviene que se note. */
function PendingNotice({ studies }: { studies: StudyPage }) {
  const pending = studies.items.filter((study) => study.status !== "confirmed").length;
  if (pending === 0) return null;
  return (
    <p className="text-muted-foreground">
      {pending === 1
        ? "Hay 1 estudio sin confirmar, que no está en los gráficos."
        : `Hay ${pending} estudios sin confirmar, que no están en los gráficos.`}
    </p>
  );
}

function EmptyHistory() {
  return (
    <section className="flex flex-col items-start gap-5 rounded-lg border border-border bg-card p-8">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-xl font-semibold">Todavía no hay estudios cargados</h2>
        <p className="text-muted-foreground">
          Subí tu primer análisis de laboratorio. Los gráficos aparecen con el primer estudio y la
          variación, a partir del segundo.
        </p>
      </div>
      <div className="flex gap-3">
        <Button asChild>
          <Link to="/estudios/nuevo">Subir mi primer estudio</Link>
        </Button>
        <Button asChild variant="ghost">
          <Link to="/?ver=eliminados">Ver los estudios eliminados</Link>
        </Button>
      </div>
    </section>
  );
}
