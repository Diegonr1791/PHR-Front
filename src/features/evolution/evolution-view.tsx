import { useSearchParams } from "react-router";

import { ErrorState, LoadingState } from "@/components/page-status";
import { SECTIONS } from "@/features/studies/sections";
import type { Section } from "@/features/studies/types";
import { getErrorMessage } from "@/lib/api-error";
import { cn } from "@/lib/utils";

import { latestOf } from "./chart";
import { OverviewChart } from "./overview-chart";
import { SeriesDetail } from "./series-detail";
import type { SectionSummary } from "./types";
import { useEvolution } from "./use-evolution";

const PERIODS = [
  { value: "todo", label: "Todo", years: null },
  { value: "5", label: "5 años", years: 5 },
  { value: "1", label: "1 año", years: 1 },
];
type Period = (typeof PERIODS)[number];
const ALL: Period = { value: "todo", label: "Todo", years: null };

function startOf({ years }: Period): string | null {
  if (years === null) return null;
  const date = new Date();
  date.setFullYear(date.getFullYear() - years);
  return new Intl.DateTimeFormat("en-CA").format(date);
}

/** Cuántos análisis se ven al entrar, si nadie eligió otra cosa. */
const DEFAULT_VISIBLE = 5;

/** Los gráficos. Todo lo que se elige va en la dirección, para volver al mismo lugar. */
export function EvolutionView() {
  const [params, setParams] = useSearchParams();
  const section: Section =
    SECTIONS.find(({ id }) => id === params.get("seccion"))?.id ?? "clinical_chemistry";
  const period = PERIODS.find(({ value }) => value === params.get("periodo")) ?? ALL;
  const evolution = useEvolution(section, startOf(period));
  const { data } = evolution;

  const setParam = (name: string, value: string) =>
    setParams(
      (current) => {
        current.set(name, value);
        if (name === "seccion") {
          current.delete("analisis");
          current.delete("detalle");
        }
        return current;
      },
      { replace: true, preventScrollReset: true },
    );

  if (!data) {
    if (evolution.isError) {
      return (
        <ErrorState
          message={getErrorMessage(evolution.error)}
          onRetry={() => void evolution.refetch()}
        />
      );
    }
    return <LoadingState label="Preparando los gráficos…" />;
  }

  const title = SECTIONS.find(({ id }) => id === data.section)?.title ?? "";
  // Primero los que tienen su último valor fuera de referencia.
  const outOfRange = data.series.filter((one) => latestOf(one).outOfRange);
  const sorted = [...outOfRange, ...data.series.filter((one) => !outOfRange.includes(one))];
  const visible =
    params.get("analisis")?.split(",") ??
    sorted
      .filter(({ points }) => points.length > 0)
      .slice(0, Math.max(DEFAULT_VISIBLE, outOfRange.length))
      .map(({ biomarker_id }) => biomarker_id);
  const current =
    sorted.find(({ biomarker_id }) => biomarker_id === params.get("detalle")) ?? sorted[0];

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap-reverse items-end justify-between gap-x-6 gap-y-3 border-b border-border">
        <div role="group" aria-label="Sección" className="-mb-px flex gap-7">
          {SECTIONS.map(({ id, title: label }) => (
            <SectionTab
              key={id}
              label={label}
              summary={data.sections.find((one) => one.section === id)}
              selected={id === section}
              onSelect={() => setParam("seccion", id)}
            />
          ))}
        </div>
        <div role="group" aria-label="Período" className="ml-auto flex gap-6">
          {PERIODS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={value === period.value}
              onClick={() => setParam("periodo", value)}
              className={cn(
                TAB,
                "text-[15px]",
                value === period.value
                  ? "font-semibold underline decoration-primary decoration-2 underline-offset-[7px]"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div
        aria-busy={evolution.isPlaceholderData}
        className={cn("flex flex-col gap-12", evolution.isPlaceholderData && "opacity-60")}
      >
        {!current ? (
          <p className="text-muted-foreground">
            No hay valores de {title.toLowerCase()}{" "}
            {period.years ? "en este período" : "en tus estudios confirmados"}.
          </p>
        ) : (
          <>
            <OverviewChart
              key={data.section}
              title={title}
              series={sorted}
              tableSeries={data.series}
              records={data.records}
              visible={sorted
                .map(({ biomarker_id }) => biomarker_id)
                .filter((id) => visible.includes(id))}
              onVisibleChange={(ids) => setParam("analisis", ids.join(","))}
            />
            <SeriesDetail
              series={sorted}
              current={current}
              records={data.records}
              onSelect={(id) => setParam("detalle", id)}
            />
          </>
        )}
      </div>
    </div>
  );
}

const TAB =
  "cursor-pointer rounded-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40";

function SectionTab({
  label,
  summary,
  selected,
  onSelect,
}: {
  label: string;
  summary: SectionSummary | undefined;
  selected: boolean;
  onSelect: () => void;
}) {
  const outOfRange = summary?.out_of_range_count ?? 0;
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        TAB,
        "flex items-baseline gap-2 border-b-2 pb-2.5 whitespace-nowrap",
        selected
          ? "border-primary font-semibold"
          : "border-transparent text-muted-foreground hover:text-foreground",
      )}
    >
      {label}
      {outOfRange > 0 ? (
        <span className="text-sm font-normal text-destructive">
          {outOfRange} fuera <span className="sr-only">de referencia</span>
        </span>
      ) : (
        !summary?.biomarkers_count && <span className="text-sm font-normal">sin valores</span>
      )}
    </button>
  );
}
