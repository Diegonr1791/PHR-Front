import { useState } from "react";

import { formatStudyDate } from "@/features/studies/format";
import { isOutOfRange } from "@/features/studies/level";
import type { StudyRef } from "@/features/studies/types";
import { cn } from "@/lib/utils";

import {
  columnCenter,
  formatRange,
  overviewChart,
  valueWithLevel,
  type OverviewLine,
} from "./chart";
import { ChartScroll } from "./chart-scroll";
import { SeriesPicker } from "./series-picker";
import type { EvolutionPoint, EvolutionSeries } from "./types";
import { useScrollToNewest } from "./use-scroll-to-newest";

type Data = { title: string; series: EvolutionSeries[]; records: StudyRef[] };
type OverviewChartProps = Data & {
  /** Los mismos análisis en el orden del catálogo, que es el de la tabla. */
  tableSeries: EvolutionSeries[];
  visible: string[];
  onVisibleChange: (visible: string[]) => void;
};

/** El gráfico principal: los análisis elegidos de la sección, cada uno según su referencia. */
export function OverviewChart({
  title,
  series,
  tableSeries,
  records,
  visible,
  onVisibleChange,
}: OverviewChartProps) {
  const [chosen, setChosen] = useState<string | null>(null);
  const [hovered, setHovered] = useState<{ line: OverviewLine; index: number } | null>(null);
  const shown = series.filter(({ biomarker_id }) => visible.includes(biomarker_id));
  const { height, maximumY, minimumY, lines } = overviewChart(
    shown,
    records.map(({ id }) => id),
  );
  const selected = lines.find((line) => line.series.biomarker_id === chosen) ?? lines[0];
  const unplaced = shown.filter((one) => !lines.some((line) => line.series === one));
  // Los marcadores virales suelen informarse con palabras: no hay nada para dibujar.
  const onlyText = series.every(
    ({ points, hidden }) =>
      points.length === 0 && hidden.every(({ reason }) => reason === "not_numeric"),
  );
  const select = (line: OverviewLine) => setChosen(line.series.biomarker_id);

  return (
    <section aria-label={title} className="flex min-w-0 flex-col gap-6">
      <div className="flex items-center justify-between gap-6">
        <h2 className="text-2xl font-semibold">{title}</h2>
        {!onlyText && <SeriesPicker series={series} visible={visible} onChange={onVisibleChange} />}
      </div>
      {onlyText && (
        <p className="text-muted-foreground">
          Estos resultados no son números, así que se comparan en la tabla y no en un gráfico.
        </p>
      )}
      {!onlyText && shown.length === 0 && (
        <p className="py-10 text-muted-foreground">
          Elegí al menos un análisis para ver el gráfico.
        </p>
      )}
      {selected && (
        <div className="grid grid-cols-[minmax(0,1fr)_230px]">
          <ChartScroll columns={records.length}>
            <div className="relative" style={{ height: height + 32 }}>
              <div
                className="absolute inset-x-0 border-y border-border"
                style={{ top: maximumY, height: minimumY - maximumY }}
              />
              <span
                className="absolute left-0 -translate-y-[22px] text-[13px] text-muted-foreground"
                style={{ top: maximumY }}
              >
                Máximo
              </span>
              <span
                className="absolute left-0 translate-y-[3px] text-[13px] text-muted-foreground"
                style={{ top: minimumY }}
              >
                Mínimo
              </span>
              <svg
                viewBox={`0 0 100 ${height}`}
                preserveAspectRatio="none"
                aria-hidden
                className="pointer-events-none absolute inset-x-0 top-0 w-full overflow-visible"
                style={{ height }}
              >
                {/* La línea elegida va última, para que quede encima de las demás. */}
                {[...lines.filter((line) => line !== selected), selected].map((line) => (
                  <g key={line.series.biomarker_id} fill="none" strokeLinejoin="round">
                    {line === selected && (
                      <path
                        d={line.leader}
                        className="stroke-border"
                        vectorEffect="non-scaling-stroke"
                      />
                    )}
                    <path
                      d={line.path}
                      strokeWidth={line === selected ? 2.5 : 1.5}
                      className={
                        line === selected ? "stroke-primary" : "stroke-muted-foreground/45"
                      }
                      vectorEffect="non-scaling-stroke"
                    />
                  </g>
                ))}
              </svg>
              {/* Los puntos son un atajo del mouse: con teclado se usan los nombres y la tabla. */}
              {lines.flatMap((line) =>
                line.points.map(({ point, x, y }, index) => (
                  <span
                    key={`${line.series.biomarker_id}-${point.record_id}`}
                    aria-hidden
                    onClick={() => select(line)}
                    onMouseEnter={() => setHovered({ line, index })}
                    onMouseLeave={() => setHovered(null)}
                    className={cn(
                      "absolute flex size-6 -translate-1/2 cursor-pointer items-center justify-center",
                      line === selected && "z-10",
                    )}
                    style={{ left: `${x}%`, top: y }}
                  >
                    <span className={cn("rounded-full", dotClass(point, line === selected))} />
                  </span>
                )),
              )}
              {selected.points.map(({ point, x, y }) => (
                <span
                  key={point.record_id}
                  aria-hidden
                  className={cn(
                    "pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-[28px] text-[15px] leading-tight font-semibold whitespace-nowrap [text-shadow:0_0_2px_var(--background),0_0_2px_var(--background),0_0_3px_var(--background),0_0_3px_var(--background)]",
                    isOutOfRange(point.level) && "text-destructive",
                  )}
                  style={{ left: `${x}%`, top: clearAbove(lines, x, y) }}
                >
                  {valueWithLevel(point)}
                </span>
              ))}
              {hovered && hovered.line.series !== selected.series && (
                <HoverTag line={hovered.line} index={hovered.index} />
              )}
              {records.map((record, index) => (
                <span
                  key={record.id}
                  className="absolute -translate-x-1/2 text-[13px] whitespace-nowrap text-muted-foreground"
                  style={{ left: `${columnCenter(index, records.length)}%`, top: height + 8 }}
                >
                  {dateOf(record)}
                </span>
              ))}
            </div>
          </ChartScroll>
          <div className="relative" role="group" aria-label="Análisis para destacar">
            {lines.map((line) => (
              <button
                key={line.series.biomarker_id}
                type="button"
                aria-pressed={line === selected}
                onClick={() => select(line)}
                className={cn(
                  "absolute left-3 flex h-[26px] max-w-full -translate-y-1/2 cursor-pointer items-center gap-1.5 rounded-sm text-[15px] outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/40",
                  line === selected ? "font-semibold" : "text-muted-foreground",
                )}
                style={{ top: line.labelY }}
              >
                <span className="truncate">{line.series.name}</span>{" "}
                <span
                  className={cn("whitespace-nowrap", line.latest.outOfRange && "text-destructive")}
                >
                  {line.latest.text}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
      {selected && (
        <p className="text-sm text-muted-foreground">
          Cada línea se ubica según su propia referencia: entre el mínimo y el máximo, el valor es
          normal. Tocá un nombre para ver sus valores.
        </p>
      )}
      {!onlyText && unplaced.length > 0 && (
        <p className="text-sm text-muted-foreground">
          No se pueden ubicar en este gráfico, porque falta su referencia o el resultado no es un
          número: {unplaced.map(({ name }) => name).join(", ")}.
        </p>
      )}
      <ValuesTable
        title={title}
        series={tableSeries}
        records={records}
        selectedId={selected?.series.biomarker_id}
      />
    </section>
  );
}

function dateOf(record: StudyRef): string {
  return record.study_date ? formatStudyDate(record.study_date) : "Sin fecha";
}

/** Lo que está fuera de referencia se nota en el punto, no en toda la línea. */
function dotClass(point: EvolutionPoint, selected: boolean): string {
  if (isOutOfRange(point.level))
    return selected ? "size-2.5 bg-destructive" : "size-2 bg-destructive";
  return selected ? "size-2.5 bg-primary" : "size-1 bg-muted-foreground/60";
}

/** Altura libre para escribir un valor: por encima de los puntos que tenga pegados arriba. */
function clearAbove(lines: OverviewLine[], x: number, y: number): number {
  return lines
    .flatMap((line) => line.points.filter((point) => point.x === x && point.y < y))
    .sort((a, b) => b.y - a.y)
    .reduce((free, point) => (free - point.y < 34 ? point.y : free), y);
}

function HoverTag({ line, index }: { line: OverviewLine; index: number }) {
  const located = line.points[index];
  if (!located) return null;
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-[34px] rounded-sm border border-border bg-card px-1.5 py-0.5 text-sm leading-tight font-semibold whitespace-nowrap"
      style={{ left: `${located.x}%`, top: located.y }}
    >
      {line.series.name}: {valueWithLevel(located.point)} {line.series.unit}
    </span>
  );
}

/** Los mismos datos en una tabla, con los valores reales. */
function ValuesTable({ title, series, records, selectedId }: Data & { selectedId?: string }) {
  const scroller = useScrollToNewest(records.length);
  return (
    <div ref={scroller} className="overflow-x-auto rounded-md border border-border-subtle bg-card">
      <table
        aria-label={`Valores de ${title.toLowerCase()} por fecha`}
        className="w-full text-left text-[15px] [&_td]:px-3 [&_td]:py-2 [&_td]:whitespace-nowrap [&_th]:px-3 [&_th]:py-2"
      >
        <thead className="bg-surface text-[13px] text-muted-foreground">
          <tr>
            <th scope="col" className="sticky left-0 bg-surface">
              Análisis
            </th>
            <th scope="col">Referencia</th>
            {records.map((record) => (
              <th key={record.id} scope="col" className="whitespace-nowrap">
                {dateOf(record)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {series.map((one) => {
            const last = one.points.at(-1);
            return (
              <tr
                key={one.biomarker_id}
                className={cn(
                  "border-t border-border-subtle",
                  one.biomarker_id === selectedId && "bg-primary-tint",
                )}
              >
                <th
                  scope="row"
                  className={cn(
                    "sticky left-0 font-semibold",
                    one.biomarker_id === selectedId ? "bg-primary-tint" : "bg-card",
                  )}
                >
                  {one.name}
                </th>
                <td className="text-muted-foreground">
                  {last ? `${formatRange(last.ref_low, last.ref_high)} ${one.unit}` : one.unit}
                </td>
                {records.map(({ id }) => (
                  <ValueCell key={id} series={one} studyId={id} />
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function ValueCell({ series, studyId }: { series: EvolutionSeries; studyId: string }) {
  const point = series.points.find(({ record_id }) => record_id === studyId);
  if (point) {
    return (
      <td className={isOutOfRange(point.level) ? "font-semibold text-destructive" : undefined}>
        {valueWithLevel(point)}
      </td>
    );
  }
  const hidden = series.hidden.find(({ record_id }) => record_id === studyId);
  return (
    <td className="text-muted-foreground">
      {hidden ? `${hidden.value_printed} ${hidden.unit_printed ?? ""}` : "Sin dato"}
    </td>
  );
}
