import { useEffect, useReducer, useRef, useState } from "react";
import { Link, Navigate, useBlocker, useNavigate, useParams } from "react-router";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { ErrorState, LoadingState } from "@/components/page-status";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getApiError, getErrorMessage } from "@/lib/api-error";

import { describeStudy, formatLongDate } from "./format";
import { OriginalViewer } from "./original-viewer";
import { countPending, reviewReducer, startReview, toRequest } from "./review";
import { ReviewTables } from "./review-table";
import { StudyHeader } from "./study-header";
import type { Biomarker, StudyDetail } from "./types";
import { useBiomarkers, useSaveReview, useStudy } from "./use-studies";

/** Estado de navegación con el que se vuelve a Mi historia después de guardar. */
export const STUDY_SAVED = "study-saved";

/** Revisar lo que leyó la IA, cargar los valores a mano o corregir un estudio confirmado. */
export function ReviewPage() {
  const { studyId = "" } = useParams();
  const study = useStudy(studyId);
  const biomarkers = useBiomarkers();
  // Al cambiar, el formulario arranca de nuevo con lo que hay en el servidor.
  const [version, setVersion] = useState(0);

  const failed = [study, biomarkers].find((query) => query.isError);
  if (failed) {
    return (
      <ErrorState
        message={getErrorMessage(failed.error)}
        onRetry={() => void Promise.all([study.refetch(), biomarkers.refetch()])}
      />
    );
  }
  // No alcanza con lo guardado en memoria: se edita sobre la última versión del servidor.
  if (!study.isFetchedAfterMount || !study.data || !biomarkers.data) {
    return <LoadingState label="Cargando los valores…" />;
  }
  if (study.data.status === "draft" || study.data.status === "processing") {
    return <Navigate to={`/estudios/${studyId}`} replace />;
  }
  return (
    <ReviewForm
      key={`${studyId}-${version}`}
      study={study.data}
      catalog={biomarkers.data}
      onReload={async () => {
        await study.refetch();
        setVersion((value) => value + 1);
      }}
    />
  );
}

function headerFor(status: StudyDetail["status"]) {
  if (status === "confirmed") {
    return {
      title: "Corregí los valores",
      description: "Los cambios se guardan recién cuando tocás Guardar cambios.",
    };
  }
  if (status === "failed") {
    return {
      title: "Cargá los valores a mano",
      description: "Copialos del original. Nada se guarda hasta que confirmes.",
    };
  }
  return {
    title: "Revisá los valores",
    description:
      "Compará con el original y corregí lo que haga falta. Nada se guarda hasta que confirmes.",
  };
}

function ReviewForm({
  study,
  catalog,
  onReload,
}: {
  study: StudyDetail;
  catalog: Biomarker[];
  onReload: () => Promise<void>;
}) {
  const navigate = useNavigate();
  const save = useSaveReview(study.id);
  const [state, dispatch] = useReducer(reviewReducer, null, () => startReview(study, catalog));
  const content = useRef<HTMLDivElement>(null);

  const pending = countPending(state);
  const count = state.rows.filter((row) => !row.removed).length;
  const confirmed = study.status === "confirmed";
  const scanned = study.warnings.some((warning) => warning.code === "no_text");
  const changedElsewhere = save.isError && getApiError(save.error).code === "record_changed";

  const blocker = useBlocker(
    ({ nextLocation }) => state.touched && nextLocation.state !== STUDY_SAVED,
  );
  useEffect(() => {
    if (!state.touched) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [state.touched]);

  const submit = () => {
    save.mutate(toRequest(state), {
      onSuccess: () => void navigate("/", { state: STUDY_SAVED }),
    });
  };
  const goToPending = () => {
    const target = content.current?.querySelector<HTMLElement>("[data-pending]");
    target?.scrollIntoView({ block: "center" });
    target?.querySelector<HTMLElement>("input")?.focus({ preventScroll: true });
  };

  return (
    <>
      <StudyHeader {...headerFor(study.status)} />
      <div className="grid items-start gap-7 xl:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]">
        <OriginalViewer studyId={study.id} files={study.files} />

        {/* Sin <form>: un Enter al corregir un valor no tiene que guardar todo el estudio. */}
        <div ref={content} className="flex min-w-0 flex-col gap-6">
          {pending > 0 && !confirmed && (
            <Alert variant="warning" role="status" className="text-base">
              <strong className="font-semibold">{pendingLabel(pending)}</strong> Están marcados
              abajo.{" "}
              <Button variant="link" className="h-auto p-0" onClick={goToPending}>
                Ir al primero
              </Button>
            </Alert>
          )}
          {scanned && (
            <p className="text-muted-foreground">
              El informe es una foto o está escaneado, así que no pudimos comprobar los valores
              contra su texto. Compará todos con el original.
            </p>
          )}
          {study.similar_record && (
            <Alert variant="warning" role="note">
              Este estudio parece repetido: ya tenés uno {describeStudy(study.similar_record)}. Si
              es otro, podés guardarlo igual.{" "}
              <Link
                to={`/estudios/${study.similar_record.id}`}
                className="text-primary underline underline-offset-4"
              >
                Ver el que ya está
              </Link>
            </Alert>
          )}

          <div className="grid grid-cols-[180px_minmax(0,1fr)] gap-4 text-sm font-semibold">
            <label className="flex flex-col gap-1.5" data-pending={!state.date || undefined}>
              Fecha del estudio
              <Input
                type="date"
                aria-label="Fecha del estudio"
                max={today()}
                className={state.date ? "font-normal" : "border-warning font-normal"}
                value={state.date}
                onChange={(event) =>
                  dispatch({ type: "field", changes: { date: event.target.value } })
                }
              />
              {/* El navegador puede mostrar el mes primero: en palabras no hay confusión. */}
              <span className="font-normal text-muted-foreground">
                {formatLongDate(state.date) ?? "Copiala del original."}
              </span>
            </label>
            <label className="flex flex-col gap-1.5">
              Laboratorio
              <Input
                maxLength={255}
                className="font-normal"
                value={state.laboratory}
                onChange={(event) =>
                  dispatch({ type: "field", changes: { laboratory: event.target.value } })
                }
              />
            </label>
          </div>

          {state.missing.map((name) => (
            <MissingRow
              key={name}
              name={name}
              onAdd={() =>
                dispatch({
                  type: "add",
                  missing: name,
                  biomarker: catalog.find((biomarker) => biomarker.name === name),
                })
              }
              onDismiss={() => dispatch({ type: "dismiss", missing: name })}
            />
          ))}

          <ReviewTables rows={state.rows} catalog={catalog} dispatch={dispatch} />

          <Button
            variant="outline"
            className="self-start"
            onClick={() => dispatch({ type: "add" })}
          >
            Agregar un valor
          </Button>

          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            Notas (opcional)
            <Input
              maxLength={5000}
              placeholder="Por ejemplo, control anual"
              className="font-normal"
              value={state.notes}
              onChange={(event) =>
                dispatch({ type: "field", changes: { notes: event.target.value } })
              }
            />
          </label>

          {save.isError && (
            <Alert>
              {getErrorMessage(save.error)}{" "}
              {changedElsewhere && (
                <Button variant="link" className="h-auto p-0" onClick={() => void onReload()}>
                  Cargar la última versión
                </Button>
              )}
            </Alert>
          )}
          <div className="flex items-center justify-between gap-4 border-t border-border-subtle pt-5">
            <p className="text-[15px] text-muted-foreground">{footerLabel(pending, count)}</p>
            <Button disabled={pending > 0 || count === 0 || save.isPending} onClick={submit}>
              {save.isPending
                ? "Guardando…"
                : confirmed
                  ? "Guardar cambios"
                  : "Confirmar y guardar"}
            </Button>
          </div>
        </div>
      </div>
      {blocker.state === "blocked" && (
        <ConfirmDialog
          title="¿Salir sin guardar?"
          cancelLabel="Seguir revisando"
          confirmLabel="Salir sin guardar"
          onCancel={() => blocker.reset()}
          onConfirm={() => blocker.proceed()}
        >
          Vas a perder las correcciones que hiciste. El estudio y sus archivos quedan guardados.
        </ConfirmDialog>
      )}
    </>
  );
}

/** Hoy en la zona horaria del usuario, con el formato de `<input type="date">`. */
function today(): string {
  return new Intl.DateTimeFormat("en-CA").format(new Date());
}

function pendingLabel(count: number): string {
  return count === 1 ? "Queda 1 dato para revisar." : `Hay ${count} datos para revisar.`;
}

function footerLabel(pending: number, count: number): string {
  if (count === 0) return "Agregá al menos un valor para poder guardar.";
  if (pending > 0) return "Revisá los datos marcados para poder guardar.";
  return count === 1 ? "1 valor listo para guardar." : `${count} valores listos para guardar.`;
}

function MissingRow({
  name,
  onAdd,
  onDismiss,
}: {
  name: string;
  onAdd: () => void;
  onDismiss: () => void;
}) {
  return (
    <div
      data-pending
      className="flex items-center justify-between gap-4 rounded-md border border-warning/30 bg-warning/5 px-3.5 py-2.5"
    >
      <p>
        <strong className="font-semibold">{name}</strong> parece estar en el informe, pero no lo
        leímos.
      </p>
      <div className="flex shrink-0 gap-2">
        <Button variant="outline" size="sm" onClick={onAdd}>
          Agregarlo<span className="sr-only">: {name}</span>
        </Button>
        <Button variant="ghost" size="sm" onClick={onDismiss}>
          No hace falta<span className="sr-only">: {name}</span>
        </Button>
      </div>
    </div>
  );
}
