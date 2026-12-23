import { Link, useSearchParams } from "react-router";

import { ErrorState, LoadingState } from "@/components/page-status";
import { formatStudyDate } from "@/features/studies/format";
import { isOutOfRange, levelLabel } from "@/features/studies/level";
import { StudyHeader } from "@/features/studies/study-header";
import type { StudyDetail, StudyResult } from "@/features/studies/types";
import { useBiomarkers, useStudy } from "@/features/studies/use-studies";
import { getErrorMessage } from "@/lib/api-error";

import { formatChange } from "./chart";
import { compareStudies, type ComparisonRow } from "./compare";

/** Dos estudios lado a lado, análisis por análisis. */
export function ComparePage() {
  const [params] = useSearchParams();
  const first = useStudy(params.get("a") ?? "");
  const second = useStudy(params.get("b") ?? "");
  const biomarkers = useBiomarkers();

  const failed = [first, second, biomarkers].find((query) => query.isError);
  if (failed) {
    return (
      <ErrorState
        message={getErrorMessage(failed.error)}
        onRetry={() => void Promise.all([first.refetch(), second.refetch(), biomarkers.refetch()])}
      />
    );
  }
  if (!first.data || !second.data || !biomarkers.data) {
    return <LoadingState label="Cargando los estudios…" />;
  }

  // El más viejo va a la izquierda, sin importar en qué orden se eligieron.
  const inOrder = (first.data.study_date ?? "") <= (second.data.study_date ?? "");
  const [older, newer] = inOrder ? [first.data, second.data] : [second.data, first.data];
  const rows = compareStudies(older, newer, biomarkers.data);

  return (
    <>
      <StudyHeader
        title="Comparar dos estudios"
        description="Los valores están como figuran en cada informe, con su propia referencia."
      />
      <div className="overflow-hidden rounded-lg border border-border bg-card">
        <table className="w-full table-fixed text-left [&_td]:px-3 [&_td]:py-2.5 [&_td]:align-top [&_td]:break-words [&_th]:px-3 [&_th]:py-2.5 [&_th]:align-top">
          <thead className="bg-surface text-[13px] text-muted-foreground">
            <tr>
              <th scope="col" className="w-[28%]">
                Análisis
              </th>
              <StudyHeading study={older} />
              <StudyHeading study={newer} />
              <th scope="col" className="w-[18%]">
                Variación
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key} className="border-t border-border-subtle">
                <th scope="row" className="font-semibold">
                  {row.name}
                </th>
                <ValueCell result={row.older} />
                <ValueCell result={row.newer} />
                <td>{changeLabel(row)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

function changeLabel({ change, differentUnit, older }: ComparisonRow): string {
  if (differentUnit) return "Otra unidad";
  if (change === null) return "";
  const base = older?.value_numeric;
  const percent = base
    ? ` (${formatChange(Math.round((change / Math.abs(base)) * 1000) / 10)}%)`
    : "";
  return `${formatChange(change)}${percent}`;
}

function StudyHeading({ study }: { study: StudyDetail }) {
  return (
    <th scope="col">
      <Link
        to={`/estudios/${study.id}`}
        className="rounded-sm text-[15px] text-primary underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
      >
        {study.study_date ? formatStudyDate(study.study_date) : "Sin fecha"}
      </Link>
      {study.laboratory && <span className="block font-normal">{study.laboratory}</span>}
    </th>
  );
}

function ValueCell({ result }: { result: StudyResult | undefined }) {
  if (!result) return <td className="text-muted-foreground">Sin dato</td>;
  const { value_printed, unit_printed, reference_printed, level } = result;
  return (
    <td>
      <span className={isOutOfRange(level) ? "font-semibold text-destructive" : "font-semibold"}>
        {value_printed}
        {isOutOfRange(level) && ` ${levelLabel(level)}`}
      </span>{" "}
      <span className="text-muted-foreground">{unit_printed}</span>
      {reference_printed && (
        <span className="block text-[13px] text-muted-foreground">Ref.: {reference_printed}</span>
      )}
    </td>
  );
}
