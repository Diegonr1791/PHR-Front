import { Link, useLocation } from "react-router";

import { PageHeader } from "@/components/page-header";
import { ErrorState, LoadingState } from "@/components/page-status";
import { SuccessMessage } from "@/components/success-message";
import { Button } from "@/components/ui/button";
import { DeletedVisits } from "@/features/medication/deleted-visits";
import { summarize } from "@/features/medication/format";
import { MedicationView } from "@/features/medication/medication-view";
import { NEW_VISIT_URL, VISIT_DELETED, VISIT_SAVED } from "@/features/medication/routes";
import { useMedication } from "@/features/medication/use-medication";
import { getErrorMessage } from "@/lib/api-error";

import { HistoryTabs } from "./history-tabs";

/** Mi historia con la pestaña Medicación abierta. No depende de los estudios. */
export function MedicationTab({ deleted }: { deleted: boolean }) {
  const medication = useMedication();
  const { state } = useLocation();
  const { data } = medication;

  return (
    <>
      <div className="flex items-end justify-between gap-6">
        <PageHeader
          title="Mi historia"
          description={data ? summarize(data) : "Lo que tomás y cómo fue cambiando."}
        />
        {data && data.visits.length > 0 && (
          <Button asChild>
            <Link to={NEW_VISIT_URL}>Cargar visita</Link>
          </Button>
        )}
      </div>
      {state === VISIT_SAVED && <SuccessMessage>Guardamos la visita.</SuccessMessage>}
      {state === VISIT_DELETED && (
        <SuccessMessage>
          Eliminamos la visita. Podés recuperarla desde las visitas eliminadas.
        </SuccessMessage>
      )}
      {deleted ? (
        <DeletedVisits />
      ) : (
        <>
          <HistoryTabs value="medicacion" />
          {data ? (
            <MedicationView medication={data} />
          ) : medication.isError ? (
            <ErrorState
              message={getErrorMessage(medication.error)}
              onRetry={() => void medication.refetch()}
            />
          ) : (
            <LoadingState label="Cargando tu medicación…" />
          )}
        </>
      )}
    </>
  );
}
