import { useSearchParams } from "react-router";

import { ErrorState, LoadingState } from "@/components/page-status";
import { ToggleGroup } from "@/components/ui/toggle-group";
import { isOutOfRange } from "@/features/studies/level";
import { SECTIONS } from "@/features/studies/sections";
import type { Section } from "@/features/studies/types";
import { getErrorMessage } from "@/lib/api-error";
import { cn } from "@/lib/utils";

import { OverviewChart } from "./overview-chart";
import { SeriesCard } from "./series-card";
import type { SectionSummary } from "./types";
import { useEvolution } from "./use-evolution";

const PERIODS = [
  { value: "todo", label: "Todo", years: null },
  { value: "5", label: "Últimos 5 años", years: 5 },
  { value: "1", label: "Último año", years: 1 },
];
type Period = (typeof PERIODS)[number];
const ALL: Period = { value: "todo", label: "Todo", years: null };

function startOf({ years }: Period): string | null {
  if (years === null) return null;
  const date = new Date();
  date.setFullYear(date.getFullYear() - years);
  return new Intl.DateTimeFormat("en-CA").format(date);
}

/** Los gráficos. La sección y el período van en la dirección, para volver al mismo lugar. */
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
        return current;
      },
      { replace: true },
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
  const lastIsOut = (one: (typeof data.series)[number]) =>
    isOutOfRange(one.points.at(-1)?.level) ? 0 : 1;
  const sorted = [...data.series].sort((a, b) => lastIsOut(a) - lastIsOut(b));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div role="group" aria-label="Sección" className="flex shrink-0 gap-3">
          {SECTIONS.map(({ id, title: label }) => (
            <SectionButton
              key={id}
              label={label}
              summary={data.sections.find((one) => one.section === id)}
              selected={id === section}
              onSelect={() => setParam("seccion", id)}
            />
          ))}
        </div>
        <ToggleGroup
          label="Período"
          options={PERIODS}
          value={period.value}
          onChange={(value) => setParam("periodo", value)}
        />
      </div>

      <div
        aria-busy={evolution.isPlaceholderData}
        className={cn("flex flex-col gap-6", evolution.isPlaceholderData && "opacity-60")}
      >
        {data.series.length === 0 ? (
          <p className="rounded-lg border border-border bg-card p-8 text-muted-foreground">
            No hay valores de {title.toLowerCase()}{" "}
            {period.years ? "en este período" : "en tus estudios confirmados"}.
          </p>
        ) : (
          <>
            <OverviewChart
              key={data.section}
              title={title}
              series={data.series}
              records={data.records}
            />
            <h2 className="mt-2 text-2xl font-semibold">Cada análisis por separado</h2>
            <div className="grid grid-cols-2 items-start gap-5">
              {sorted.map((series) => (
                <SeriesCard key={series.biomarker_id} series={series} records={data.records} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function SectionButton({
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
        "min-h-16 rounded-md border px-5 py-2.5 text-left leading-snug outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40",
        selected ? "border-primary bg-primary-tint" : "border-border bg-card hover:bg-surface",
      )}
    >
      <span className="block text-[17px] font-semibold">{label}</span>
      <span
        className={cn("block text-sm", outOfRange ? "text-destructive" : "text-muted-foreground")}
      >
        {summaryLabel(summary?.biomarkers_count ?? 0, outOfRange)}
      </span>
    </button>
  );
}

function summaryLabel(count: number, outOfRange: number): string {
  if (count === 0) return "Sin valores";
  return outOfRange > 0 ? `${outOfRange} fuera de referencia` : "Nada fuera de referencia";
}
