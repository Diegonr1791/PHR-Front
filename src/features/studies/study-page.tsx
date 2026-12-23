import { Check, Circle, CircleAlert, Info } from "lucide-react";
import type { ReactNode } from "react";
import { Link, useParams } from "react-router";

import { ErrorState, LoadingState, Spinner } from "@/components/page-status";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { errorMessage, getApiError, getErrorMessage } from "@/lib/api-error";
import { useDelayedFlag } from "@/lib/use-delayed-flag";

import { DiscardButton } from "./discard-button";
import { StudyHeader, UploadHeader } from "./study-header";
import type { StudyDetail } from "./types";
import { UploadPanel } from "./upload-panel";
import { useReadingProgress, useRetryReading, useStudy } from "./use-studies";

/** Un estudio en curso: lo que se muestra depende de su estado en el servidor. */
export function StudyPage() {
  const { studyId = "" } = useParams();
  const study = useStudy(studyId);

  if (study.isPending) return <LoadingState label="Cargando el estudio…" />;
  if (study.isError && !study.data) {
    const { status } = getApiError(study.error);
    // 422: la dirección no tiene un identificador válido.
    if (status === 404 || status === 422) {
      return <ErrorState message={errorMessage("record_not_found")} />;
    }
    return (
      <ErrorState message={getErrorMessage(study.error)} onRetry={() => void study.refetch()} />
    );
  }

  const { data } = study;
  return (
    <>
      {data.status === "draft" ? <UploadHeader /> : <StudyHeader title="Subir un estudio" />}
      {data.status === "draft" ? (
        <UploadPanel key={data.id} draft={data} />
      ) : (
        <div aria-live="polite">
          {data.status === "processing" ? (
            <ReadingPanel studyId={data.id} />
          ) : data.status === "failed" ? (
            <FailedPanel study={data} />
          ) : (
            <ReadyPanel study={data} />
          )}
        </div>
      )}
    </>
  );
}

function Panel({ children }: { children: ReactNode }) {
  return (
    <section className="flex flex-col gap-6 rounded-lg border border-border bg-card p-10">
      {children}
    </section>
  );
}

function PanelTitle({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <h2 className="text-2xl font-semibold">{title}</h2>
      <p className="text-muted-foreground">{children}</p>
    </div>
  );
}

/** Gemini gratuito suele estar saturado: pasado un minuto se explica la demora. */
export const SLOW_READING_MS = 60_000;

function ReadingPanel({ studyId }: { studyId: string }) {
  const reading = useReadingProgress(studyId);
  const slow = useDelayedFlag(true, SLOW_READING_MS);

  return (
    <Panel>
      <PanelTitle title="Estamos leyendo tu estudio">
        {slow
          ? "Está tardando más de lo habitual porque el servicio de lectura tiene mucha demanda. Seguimos probando, hasta unos 10 minutos."
          : "Puede tardar un minuto."}{" "}
        Si salís de esta pantalla, seguimos igual y lo encontrás en Mi historia.
      </PanelTitle>
      <Steps done={false} />
      {reading.isError && (
        <Alert variant="warning">
          No pudimos consultar cómo va la lectura. Seguimos intentando, no hace falta que hagas
          nada.
        </Alert>
      )}
    </Panel>
  );
}

function Steps({ done }: { done: boolean }) {
  const check = <Check className="size-[18px] shrink-0 text-primary" aria-hidden />;
  return (
    <ul className="flex flex-col gap-3.5 [&>li]:flex [&>li]:items-center [&>li]:gap-3">
      <li>
        {check}
        Archivos guardados
      </li>
      <li>
        {done ? check : <Spinner className="size-[18px] shrink-0" />}
        Leer los valores del informe
      </li>
      <li>
        {done ? (
          check
        ) : (
          <Circle className="size-[18px] shrink-0 text-muted-foreground/60" aria-hidden />
        )}
        Buscar datos dudosos o faltantes
      </li>
    </ul>
  );
}

function ReadyPanel({ study }: { study: StudyDetail }) {
  const confirmed = study.status === "confirmed";
  return (
    <Panel>
      <PanelTitle title={confirmed ? "Este estudio ya está confirmado" : "Ya leímos tu estudio"}>
        {foundLabel(study.results.length)} {!confirmed && attentionLabel(study)}
      </PanelTitle>
      {!confirmed && <Steps done />}
      <div className="flex gap-3">
        <Button asChild>
          <Link to={`/estudios/${study.id}/revisar`}>
            {confirmed ? "Ver o corregir los valores" : "Revisar los valores"}
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/">{confirmed ? "Volver a Mi historia" : "Más tarde"}</Link>
        </Button>
      </div>
    </Panel>
  );
}

function foundLabel(count: number): string {
  return count === 1 ? "Encontramos 1 valor." : `Encontramos ${count} valores.`;
}

/** Filas con algo dudoso, posibles filas salteadas y la fecha, si falta. */
function attentionLabel({ results, warnings, study_date }: StudyDetail): string {
  const count =
    results.filter((result) => result.issues.length > 0).length +
    warnings.filter((warning) => warning.code === "missing_row").length +
    (study_date ? 0 : 1);
  if (count === 0) return "";
  return count === 1
    ? "Hay 1 dato para mirar con atención."
    : `Hay ${count} datos para mirar con atención.`;
}

function FailedPanel({ study }: { study: StudyDetail }) {
  const retry = useRetryReading(study.id);
  const notLab = study.error_code === "not_a_lab_report";
  const Icon = notLab ? Info : CircleAlert;

  return (
    <Panel>
      <div className="flex gap-2.5">
        <Icon
          className={
            notLab
              ? "mt-1.5 size-[18px] shrink-0 text-warning"
              : "mt-1.5 size-[18px] shrink-0 text-destructive"
          }
          aria-hidden
        />
        {notLab ? (
          <PanelTitle title="No encontramos valores de laboratorio">
            Por ahora solo leemos análisis de laboratorio. Fijate si elegiste el archivo correcto.
          </PanelTitle>
        ) : (
          <PanelTitle title="No pudimos leer el estudio">
            {study.error_code && errorMessage(study.error_code)} Los archivos quedaron guardados.
          </PanelTitle>
        )}
      </div>
      {retry.error && <Alert>{getErrorMessage(retry.error)}</Alert>}
      <div className="flex gap-3">
        {notLab && (
          <Button asChild>
            <Link to="/estudios/nuevo">Subir otro archivo</Link>
          </Button>
        )}
        <Button
          variant={notLab ? "outline" : "default"}
          disabled={retry.isPending}
          onClick={() => retry.mutate()}
        >
          Volver a leer
        </Button>
        <Button asChild variant="outline">
          <Link to={`/estudios/${study.id}/revisar`}>Cargar a mano</Link>
        </Button>
        <DiscardButton studyId={study.id} />
      </div>
    </Panel>
  );
}
