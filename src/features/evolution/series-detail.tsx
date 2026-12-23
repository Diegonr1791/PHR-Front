import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";

import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { formatStudyDate } from "@/features/studies/format";
import { isOutOfRange, levelLabel } from "@/features/studies/level";
import type { StudyRef } from "@/features/studies/types";
import { cn } from "@/lib/utils";

import {
  DETAIL_HEIGHT,
  detailChart,
  formatChange,
  formatRange,
  formatValue,
  latestOf,
  valueWithLevel,
} from "./chart";
import { ChartScroll } from "./chart-scroll";
import type { EvolutionPoint, EvolutionSeries, HiddenValue } from "./types";

type SeriesDetailProps = {
  /** Los análisis de la sección, para elegir cuál se ve. */
  series: EvolutionSeries[];
  current: EvolutionSeries;
  records: StudyRef[];
  onSelect: (biomarkerId: string) => void;
};

/** Un análisis a la vez, en su unidad y con la referencia de cada estudio. */
export function SeriesDetail({ series, current, records, onSelect }: SeriesDetailProps) {
  const { biomarker_id, name, points, hidden } = current;
  const last = points.at(-1);
  const latest = latestOf(current);
  const index = series.indexOf(current);
  const move = (step: number) => {
    const next = series[(index + step + series.length) % series.length];
    if (next) onSelect(next.biomarker_id);
  };

  return (
    <article aria-label={name} className="flex min-w-0 flex-col gap-6">
      <div className="flex items-center justify-between gap-6">
        <h2 className="min-w-0 text-2xl font-semibold">{name}</h2>
        <div className="flex shrink-0 items-center gap-2">
          <Select
            aria-label="Análisis"
            className="w-60"
            value={biomarker_id}
            onChange={({ target }) => onSelect(target.value)}
          >
            {series.map((one) => (
              <option key={one.biomarker_id} value={one.biomarker_id}>
                {one.name}
              </option>
            ))}
          </Select>
          <Button
            variant="outline"
            className="size-10 bg-card px-0"
            aria-label="Análisis anterior"
            disabled={series.length < 2}
            onClick={() => move(-1)}
          >
            <ChevronLeft aria-hidden />
          </Button>
          <Button
            variant="outline"
            className="size-10 bg-card px-0"
            aria-label="Análisis siguiente"
            disabled={series.length < 2}
            onClick={() => move(1)}
          >
            <ChevronRight aria-hidden />
          </Button>
          <span className="ml-1 text-sm whitespace-nowrap text-muted-foreground">
            {index + 1} de {series.length}
          </span>
        </div>
      </div>
      <p className="flex flex-wrap items-baseline gap-x-3.5">
        <span className="text-[40px] leading-none font-semibold">{latest.value}</span>{" "}
        <span className="text-muted-foreground">{latest.unit}</span>{" "}
        <span
          className={cn(
            "font-semibold",
            latest.outOfRange ? "text-destructive" : "text-muted-foreground",
          )}
        >
          {latest.label}
        </span>{" "}
        {last && (
          <span className="text-muted-foreground">
            Referencia: {formatRange(last.ref_low, last.ref_high)}
          </span>
        )}
      </p>
      {points.length > 0 && <Chart key={biomarker_id} series={current} records={records} />}
      <HiddenNote
        why={points.length > 0 ? "no son un número" : null}
        values={hidden.filter(({ reason }) => reason === "not_numeric")}
      />
      <HiddenNote
        why="están en una unidad que no podemos convertir"
        values={hidden.filter(({ reason }) => reason !== "not_numeric")}
      />
    </article>
  );
}

/** Los resultados que el gráfico no puede mostrar, con el estudio de cada uno. */
function HiddenNote({ why, values }: { why: string | null; values: HiddenValue[] }) {
  if (values.length === 0) return null;
  return (
    <div className="text-sm text-muted-foreground">
      <p>{why ? `No están en el gráfico porque ${why}:` : "Resultado de cada estudio:"}</p>
      <ul className="flex flex-wrap gap-x-4 gap-y-1">
        {values.map(({ record_id, study_date, value_printed, unit_printed }) => (
          <li key={record_id}>
            <StudyLink id={record_id}>
              <span className="sr-only">Estudio del</span> {formatStudyDate(study_date)}
            </StudyLink>{" "}
            {[value_printed, unit_printed].filter(Boolean).join(" ")}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Chart({
  series: { name, unit, points },
  records,
}: {
  series: EvolutionSeries;
  records: StudyRef[];
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { y, limits, positions, line } = detailChart(points);
  const last = points.at(-1);
  const selected = points.find(({ record_id }) => record_id === selectedId);

  return (
    <>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <ChartScroll columns={points.length}>
          <div className="relative h-[274px]">
            <svg
              viewBox={`0 0 100 ${DETAIL_HEIGHT}`}
              preserveAspectRatio="none"
              aria-hidden
              className="absolute inset-x-0 top-0 w-full overflow-visible"
              style={{ height: DETAIL_HEIGHT }}
            >
              <path
                d={limits}
                fill="none"
                strokeWidth={1}
                strokeDasharray="4 4"
                className="stroke-muted-foreground/70"
                vectorEffect="non-scaling-stroke"
              />
              <path
                d={line}
                fill="none"
                strokeWidth={2}
                strokeLinejoin="round"
                className="stroke-primary"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
            {points.map((point, index) => {
              const { x = 0, y: top = 0 } = positions[index] ?? {};
              const outOfRange = isOutOfRange(point.level);
              const isSelected = point.record_id === selectedId;
              return (
                <div key={point.record_id}>
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    aria-label={pointLabel(name, unit, point)}
                    onClick={() => setSelectedId(isSelected ? null : point.record_id)}
                    className="absolute flex size-7 -translate-1/2 cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
                    style={{ left: `${x}%`, top }}
                  >
                    <span
                      className={cn(
                        "rounded-full",
                        isSelected ? "size-3.5" : "size-2",
                        outOfRange ? "bg-destructive" : "bg-primary",
                      )}
                    />
                  </button>
                  <span
                    aria-hidden
                    className={cn(
                      "pointer-events-none absolute -translate-x-1/2 leading-none font-semibold whitespace-nowrap [text-shadow:0_0_2px_var(--background),0_0_2px_var(--background),0_0_3px_var(--background),0_0_3px_var(--background)]",
                      point.level === "low" ? "translate-y-[14px]" : "-translate-y-[27px]",
                      outOfRange && "text-destructive",
                    )}
                    style={{ left: `${x}%`, top }}
                  >
                    {valueWithLevel(point)}
                  </span>
                  <span
                    aria-hidden
                    className="absolute -translate-x-1/2 text-center text-[13px] leading-[1.45] whitespace-nowrap text-muted-foreground"
                    style={{ left: `${x}%`, top: DETAIL_HEIGHT + 10 }}
                  >
                    {formatStudyDate(point.study_date)}
                    <br />
                    {point.change !== null && (
                      <span className="text-foreground">{formatChange(point.change)}</span>
                    )}
                    <br />
                    {point.change_percent !== null && `${formatChange(point.change_percent)}%`}
                  </span>
                </div>
              );
            })}
          </div>
        </ChartScroll>
        <div aria-hidden className="relative text-[13px] text-muted-foreground">
          {[last?.ref_high ?? null, last?.ref_low ?? null].map(
            (limit, index) =>
              limit !== null && (
                <span
                  key={index}
                  className="absolute right-0 -translate-y-1/2 whitespace-nowrap"
                  style={{ top: y(limit) }}
                >
                  {formatValue(limit)}
                </span>
              ),
          )}
          {/* Reserva el ancho del texto más largo: lo de arriba no ocupa lugar. */}
          <span className="invisible block h-0">{widestLimit(last)}</span>
        </div>
      </div>
      {selected && (
        <p className="flex items-center justify-between gap-3 border-t border-border-subtle pt-2.5 text-[15px]">
          <span>{studyLabel(selected, records)}</span>
          <StudyLink id={selected.record_id}>Ver el estudio</StudyLink>
        </p>
      )}
    </>
  );
}

function widestLimit(point: EvolutionPoint | undefined): string {
  return [point?.ref_low, point?.ref_high]
    .map((limit) => (limit === null || limit === undefined ? "" : formatValue(limit)))
    .reduce((widest, text) => (text.length > widest.length ? text : widest));
}

function pointLabel(name: string, unit: string, point: EvolutionPoint): string {
  const change =
    point.change === null ? "" : `. Variación: ${formatChange(point.change)} ${unit}`.trimEnd();
  const value = `${formatValue(point.value)} ${unit}`.trimEnd();
  return `${name}, ${formatStudyDate(point.study_date)}: ${value}, ${levelLabel(point.level).toLowerCase()}${change}`;
}

function studyLabel(point: EvolutionPoint, records: StudyRef[]): string {
  const laboratory = records.find(({ id }) => id === point.record_id)?.laboratory;
  return [formatStudyDate(point.study_date), laboratory].filter(Boolean).join(", ");
}

function StudyLink({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <Link
      to={`/estudios/${id}`}
      className="rounded-sm font-semibold whitespace-nowrap text-primary underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
    >
      {children}
    </Link>
  );
}
