import { useState } from "react";
import { Link } from "react-router";

import { formatStudyDate } from "@/features/studies/format";
import { isOutOfRange, levelLabel } from "@/features/studies/level";
import type { StudyRef } from "@/features/studies/types";
import { cn } from "@/lib/utils";

import {
  CARD_HEIGHT,
  cardChart,
  formatChange,
  formatRange,
  formatValue,
  valueWithLevel,
} from "./chart";
import { ChartScroll } from "./chart-scroll";
import type { EvolutionPoint, EvolutionSeries, HiddenValue } from "./types";

/** Evolución de un análisis, en su unidad y con la referencia de cada estudio. */
export function SeriesCard({ series, records }: { series: EvolutionSeries; records: StudyRef[] }) {
  const { name, unit, points, hidden } = series;
  const last = points.at(-1);
  // Si lo más nuevo es, por ejemplo, "< 0,10", arriba va eso y no un número más viejo.
  const newest = hidden
    .filter(({ study_date }) => !last || study_date > last.study_date)
    .sort((a, b) => a.study_date.localeCompare(b.study_date))
    .at(-1);

  return (
    <article
      aria-label={name}
      className="flex min-w-0 flex-col gap-3.5 rounded-lg border border-border bg-card px-6 pt-5 pb-[18px]"
    >
      <div className="flex justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-[19px] leading-snug font-semibold">{name}</h3>
          {last && (
            <p className="text-sm text-muted-foreground">
              Referencia: {formatRange(last.ref_low, last.ref_high)}
            </p>
          )}
        </div>
        {newest ? (
          <LatestValue
            value={newest.value_printed}
            unit={newest.unit_printed ?? ""}
            label="Sin clasificar"
          />
        ) : (
          last && (
            <LatestValue
              value={formatValue(last.value)}
              unit={unit}
              label={levelLabel(last.level)}
              outOfRange={isOutOfRange(last.level)}
            />
          )
        )}
      </div>
      {points.length > 0 && <Chart series={series} records={records} />}
      <HiddenNote
        why="no son un número"
        values={hidden.filter(({ reason }) => reason === "not_numeric")}
      />
      <HiddenNote
        why="están en una unidad que no podemos convertir"
        values={hidden.filter(({ reason }) => reason !== "not_numeric")}
      />
    </article>
  );
}

function LatestValue({
  value,
  unit,
  label,
  outOfRange = false,
}: {
  value: string;
  unit: string;
  label: string;
  outOfRange?: boolean;
}) {
  return (
    <div className="text-right leading-tight whitespace-nowrap">
      <p>
        <span className="text-2xl font-semibold">{value}</span>{" "}
        <span className="text-sm text-muted-foreground">{unit}</span>
      </p>
      <p
        className={cn(
          "text-[15px] font-semibold",
          outOfRange ? "text-destructive" : "text-muted-foreground",
        )}
      >
        {label}
      </p>
    </div>
  );
}

/** Los resultados que el gráfico no puede mostrar, con el estudio de cada uno. */
function HiddenNote({ why, values }: { why: string; values: HiddenValue[] }) {
  if (values.length === 0) return null;
  return (
    <div className="text-sm text-muted-foreground">
      <p>No están en el gráfico porque {why}:</p>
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

function Chart({ series: { name, unit, points }, records }: Parameters<typeof SeriesCard>[0]) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { y, band, limits, positions, line } = cardChart(points);
  const last = points.at(-1);
  const selected = points.find(({ record_id }) => record_id === selectedId);

  return (
    <>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <ChartScroll columns={points.length}>
          <div className="relative h-[224px]">
            <svg
              viewBox={`0 0 100 ${CARD_HEIGHT}`}
              preserveAspectRatio="none"
              aria-hidden
              className="absolute inset-x-0 top-0 w-full overflow-visible"
              style={{ height: CARD_HEIGHT }}
            >
              <path d={band} className="fill-surface" />
              <path
                d={limits}
                fill="none"
                strokeWidth={1.5}
                strokeDasharray="6 4"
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
                        "box-content rounded-full border-2 border-card",
                        isSelected ? "size-3.5" : "size-2.5",
                        outOfRange ? "bg-destructive" : "bg-primary",
                      )}
                    />
                  </button>
                  <span
                    aria-hidden
                    className={cn(
                      "pointer-events-none absolute -translate-x-1/2 text-[15px] leading-none font-semibold whitespace-nowrap [text-shadow:0_0_2px_var(--card),0_0_2px_var(--card),0_0_3px_var(--card),0_0_3px_var(--card)]",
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
                    style={{ left: `${x}%`, top: CARD_HEIGHT + 10 }}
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
