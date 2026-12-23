import { useState } from "react";
import { Link, useNavigate } from "react-router";

import { ConfirmDialog } from "@/components/confirm-dialog";
import { ErrorState, LoadingState } from "@/components/page-status";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api-error";

import { fileUrl } from "./api";
import { formatSize, formatStudyDate } from "./format";
import { isOutOfRange, levelLabel } from "./level";
import { SECTIONS } from "./sections";
import { StudyHeader } from "./study-header";
import type { StudyDetail, StudyFile, StudyResult } from "./types";
import { useArchiveStudy, useBiomarkers } from "./use-studies";

/** Estado de navegación con el que se vuelve a Mi historia después de eliminar. */
export const STUDY_DELETED = "study-deleted";

const LINK =
  "rounded-sm text-primary underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40";

/** El detalle de un estudio confirmado: todos sus valores, las notas y los originales. */
export function ConfirmedStudy({ study }: { study: StudyDetail }) {
  const { study_date, laboratory, results, notes, files } = study;
  const outOfRange = results.filter(({ level }) => isOutOfRange(level)).length;

  return (
    <>
      <div className="flex items-end justify-between gap-6">
        <StudyHeader
          title={study_date ? `Estudio del ${formatStudyDate(study_date)}` : "Estudio sin fecha"}
          description={[laboratory, valuesLabel(results.length, outOfRange)]
            .filter(Boolean)
            .join(". ")}
        />
        <div className="flex shrink-0 gap-3">
          <Button asChild variant="outline">
            <Link to={`/estudios/${study.id}/revisar`}>Corregir</Link>
          </Button>
          <DeleteButton studyId={study.id} />
        </div>
      </div>
      <Results results={results} />
      {notes && (
        <section className="flex flex-col gap-1.5">
          <h2 className="text-xl font-semibold">Notas</h2>
          <p className="break-words whitespace-pre-line">{notes}</p>
        </section>
      )}
      <Originals studyId={study.id} files={files} />
    </>
  );
}

function valuesLabel(count: number, outOfRange: number): string {
  const values = count === 1 ? "1 valor" : `${count} valores`;
  return outOfRange === 0
    ? `${values}, ninguno fuera de referencia`
    : `${values}, ${outOfRange} fuera de referencia`;
}

function DeleteButton({ studyId }: { studyId: string }) {
  const navigate = useNavigate();
  const archive = useArchiveStudy();
  const [asking, setAsking] = useState(false);

  return (
    <>
      <Button variant="ghost" onClick={() => setAsking(true)}>
        Eliminar
      </Button>
      {asking && (
        <ConfirmDialog
          title="¿Eliminar este estudio?"
          cancelLabel="Conservarlo"
          confirmLabel="Eliminar"
          confirmDisabled={archive.isPending}
          onCancel={() => setAsking(false)}
          onConfirm={() =>
            archive.mutate(studyId, {
              onSuccess: () => void navigate("/?ver=estudios", { state: STUDY_DELETED }),
            })
          }
        >
          <p>
            Deja de aparecer en Mi historia y en los gráficos. Podés recuperarlo cuando quieras
            desde los estudios eliminados.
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

function Results({ results }: { results: StudyResult[] }) {
  const biomarkers = useBiomarkers();

  if (!biomarkers.data) {
    return biomarkers.isError ? (
      <ErrorState
        message={getErrorMessage(biomarkers.error)}
        onRetry={() => void biomarkers.refetch()}
      />
    ) : (
      <LoadingState label="Cargando los valores…" />
    );
  }

  const catalog = new Map(biomarkers.data.map((biomarker) => [biomarker.id, biomarker]));
  const rows = results.map((result) => ({
    result,
    biomarker: catalog.get(result.biomarker_id ?? ""),
  }));
  const groups = [
    ...SECTIONS.map(({ id, title }) => ({
      title,
      rows: rows.filter(({ biomarker }) => biomarker?.section === id),
    })),
    { title: "Otros valores", rows: rows.filter(({ biomarker }) => !biomarker) },
  ];

  return groups
    .filter((group) => group.rows.length > 0)
    .map((group) => (
      <section key={group.title} aria-label={group.title} className="flex flex-col gap-2.5">
        <h2 className="text-xl font-semibold">{group.title}</h2>
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <table className="w-full table-fixed text-left [&_td]:px-3 [&_td]:py-2.5 [&_td]:align-top [&_td]:break-words [&_th]:px-3 [&_th]:py-2.5 [&_th]:align-top">
            <thead className="bg-surface text-[13px] text-muted-foreground">
              <tr>
                <th scope="col" className="w-[34%]">
                  Análisis
                </th>
                <th scope="col" className="w-[24%]">
                  Valor
                </th>
                <th scope="col" className="w-[24%]">
                  Referencia
                </th>
                <th scope="col" className="w-[18%]">
                  Resultado
                </th>
              </tr>
            </thead>
            <tbody>
              {group.rows.map(({ result, biomarker }) => (
                <ResultRow key={result.id} result={result} name={biomarker?.name} />
              ))}
            </tbody>
          </table>
        </div>
      </section>
    ));
}

/** Se muestra lo impreso en el informe, sin convertir ni redondear. */
function ResultRow({ result, name }: { result: StudyResult; name: string | undefined }) {
  const { name_printed, value_printed, unit_printed, reference_printed, level } = result;
  const renamed = name && name.toLowerCase() !== name_printed.toLowerCase();
  return (
    <tr className="border-t border-border-subtle">
      <th scope="row" className="font-semibold">
        {name ?? name_printed}
        {renamed && (
          <span className="block text-[13px] font-normal text-muted-foreground">
            En el informe: {name_printed}
          </span>
        )}
      </th>
      <td>
        <span className="font-semibold">{value_printed}</span>{" "}
        <span className="text-muted-foreground">{unit_printed}</span>
      </td>
      <td className="text-muted-foreground">{reference_printed}</td>
      <td className={isOutOfRange(level) ? "font-semibold text-destructive" : undefined}>
        {level === null && reference_printed ? "Sin clasificar" : levelLabel(level)}
      </td>
    </tr>
  );
}

function Originals({ studyId, files }: { studyId: string; files: StudyFile[] }) {
  return (
    <section className="flex flex-col gap-2.5">
      <h2 className="text-xl font-semibold">Archivos originales</h2>
      <ul className="rounded-lg border border-border bg-card">
        {files.map(({ id, original_name, size_bytes }) => (
          <li
            key={id}
            className="flex items-center gap-4 border-t border-border-subtle px-4 py-3 first:border-t-0"
          >
            <span className="min-w-0 flex-1 truncate" title={original_name}>
              {original_name}{" "}
              <span className="text-sm text-muted-foreground">{formatSize(size_bytes)}</span>
            </span>
            <a href={fileUrl(studyId, id)} target="_blank" rel="noreferrer" className={LINK}>
              Ver <span className="sr-only">{original_name}</span>
            </a>
            <a href={fileUrl(studyId, id)} download={original_name} className={LINK}>
              Descargar <span className="sr-only">{original_name}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
