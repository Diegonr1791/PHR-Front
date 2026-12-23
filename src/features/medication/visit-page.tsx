import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { BackHeader } from "@/components/back-header";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ErrorState, LoadingState } from "@/components/page-status";
import { Button } from "@/components/ui/button";
import { formatStudyDate } from "@/features/studies/format";
import { getErrorMessage } from "@/lib/api-error";

import { countLabel } from "./format";
import { MEDICATION_URL, VISIT_DELETED } from "./routes";
import { useArchiveVisit, useVisit } from "./use-medication";

const TABLE =
  "w-full table-fixed text-left [&_td]:px-4 [&_td]:py-3 [&_td]:align-top [&_td]:break-words [&_th]:px-4 [&_th]:py-3 [&_th]:align-top [&_th]:break-words";

/** Una visita completa: todo lo que se tomaba desde ese día. */
export function VisitPage() {
  const { visitId = "" } = useParams();
  const visit = useVisit(visitId);

  if (!visit.data) {
    return visit.isError ? (
      <ErrorState message={getErrorMessage(visit.error)} onRetry={() => void visit.refetch()} />
    ) : (
      <LoadingState label="Cargando la visita…" />
    );
  }

  const { id, visit_date, doctor, notes, medications } = visit.data;
  return (
    <>
      <div className="flex items-end justify-between gap-6">
        <BackHeader
          to={MEDICATION_URL}
          back="Volver a Medicación"
          title={`Visita del ${formatStudyDate(visit_date)}`}
          description={[doctor, countLabel(medications.length)].filter(Boolean).join(". ")}
        />
        <div className="flex shrink-0 gap-3">
          <Button asChild variant="outline">
            <Link to={`/medicacion/${id}/corregir`}>Corregir</Link>
          </Button>
          <DeleteButton visitId={id} />
        </div>
      </div>
      {medications.length > 0 ? (
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <table aria-label="Medicación de la visita" className={TABLE}>
            <thead className="bg-surface text-sm text-muted-foreground">
              <tr>
                <th scope="col" className="w-[32%]">
                  Medicamento
                </th>
                <th scope="col" className="w-[22%]">
                  Dosis
                </th>
                <th scope="col">Cómo se toma</th>
              </tr>
            </thead>
            <tbody>
              {medications.map(({ name, dose, instructions }) => (
                <tr key={name} className="border-t border-border-subtle">
                  <th scope="row" className="font-semibold">
                    {name}
                  </th>
                  <td className="font-semibold">{dose}</td>
                  <td>{instructions}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="rounded-lg border border-border bg-card p-8 text-muted-foreground">
          En esta visita se suspendió toda la medicación.
        </p>
      )}
      {notes && (
        <section className="flex flex-col gap-1.5">
          <h2 className="text-xl font-semibold">Anotaciones</h2>
          <p className="break-words whitespace-pre-line">{notes}</p>
        </section>
      )}
    </>
  );
}

function DeleteButton({ visitId }: { visitId: string }) {
  const navigate = useNavigate();
  const archive = useArchiveVisit();
  const [asking, setAsking] = useState(false);

  return (
    <>
      <Button variant="ghost" onClick={() => setAsking(true)}>
        Eliminar
      </Button>
      {asking && (
        <ConfirmDialog
          title="¿Eliminar esta visita?"
          cancelLabel="Conservarla"
          confirmLabel="Eliminar"
          confirmDisabled={archive.isPending}
          onCancel={() => setAsking(false)}
          onConfirm={() =>
            archive.mutate(visitId, {
              onSuccess: () => void navigate(MEDICATION_URL, { state: VISIT_DELETED }),
            })
          }
        >
          <p>
            Deja de contar para tu medicación actual y para los cambios de dosis. Podés recuperarla
            cuando quieras desde las visitas eliminadas.
          </p>
          {archive.error && (
            <p role="alert" className="mt-2 text-destructive">
              {getErrorMessage(archive.error)}
            </p>
          )}
        </ConfirmDialog>
      )}
    </>
  );
}
