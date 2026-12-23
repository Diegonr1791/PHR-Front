import { useState } from "react";

import { formatStudyDate } from "@/features/studies/format";
import { isOutOfRange, levelLabel } from "@/features/studies/level";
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
import type { EvolutionPoint, EvolutionSeries } from "./types";
import { useScrollToNewest } from "./use-scroll-to-newest";

type Props = { title: string; series: EvolutionSeries[]; records: StudyRef[] };

/** El gráfico principal: todos los análisis de la sección, cada uno según su referencia. */
export function OverviewChart({ title, series, records }: Props) {
  const [chosen, setChosen] = useState<string | null>(null);
  const [hovered, setHovered] = useState<{ line: OverviewLine; index: number } | null>(null);
  const { height, maximumY, minimumY, lines } = overviewChart(
    series,
    records.map(({ id }) => id),
  );
  const selected =
    lines.find((line) => line.series.biomarker_id === chosen) ??
    lines.find((line) => line.outOfRange) ??
    lines[0];
  const unplaced = series.filter((one) => !lines.some((line) => line.series === one));
  const select = (line: OverviewLine) => setChosen(line.series.biomarker_id);

  return (
    <article className="flex min-w-0 flex-col gap-5 rounded-lg border border-border bg-card p-6">
      <div>
        <h2 className="text-2xl font-semibold">{title}, todos los análisis</h2>
        <p className="max-w-[760px] text-[15px] text-muted-foreground">
          Como cada análisis tiene su unidad, las líneas se ubican según su propia referencia:
          dentro de la franja, entre el mínimo y el máximo, el valor es normal. Tocá un nombre para
          ver sus valores.
        </p>
      </div>

      {selected && (
        <div className="grid grid-cols-[minmax(0,1fr)_230px]">
          <ChartScroll columns={records.length}>
            <div className="relative" style={{ height: height + 32 }}>
              <div
                className="absolute inset-x-0 border-y-[1.5px] border-dashed border-muted-foreground/70 bg-surface"
                style={{ top: maximumY, height: minimumY - maximumY }}
              />
              <span
                className="absolute left-2 -translate-y-[22px] text-[13px] text-muted-foreground"
                style={{ top: maximumY }}
              >
                Máximo
              </span>
              <span
                className="absolute left-2 translate-y-[3px] text-[13px] text-muted-foreground"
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
                    <path
                      d={line.leader}
                      className="stroke-border"
                      vectorEffect="non-scaling-stroke"
                    />
                    <path
                      d={line.path}
                      strokeWidth={line === selected ? 3 : 1.5}
                      className={strokeClass(line, line === selected)}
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
                    <span
                      className={cn(
                        "box-content rounded-full border-2 border-card",
                        line === selected ? "size-2.5" : "size-1.5",
                        dotClass(point, line === selected),
                      )}
                    />
                  </span>
                )),
              )}
              {selected.points.map(({ point, x, y }) => (
                <ValueTag key={point.record_id} point={point} x={x} y={y} />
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
                  "absolute left-1 h-[26px] max-w-full -translate-y-1/2 truncate rounded-md px-2 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40",
                  line === selected ? "bg-primary-tint font-semibold" : "hover:bg-surface",
                  line.outOfRange
                    ? "font-semibold text-destructive"
                    : line !== selected && "text-muted-foreground",
                )}
                style={{ top: line.labelY }}
              >
                {line.series.name}
                {line.outOfRange &&
                  `, ${levelLabel(line.series.points.at(-1)?.level ?? null).toLowerCase()}`}
              </button>
            ))}
          </div>
        </div>
      )}
      {unplaced.length > 0 && (
        <p className="text-sm text-muted-foreground">
          No se pueden ubicar en este gráfico, porque falta su referencia o el resultado no es un
          número: {unplaced.map(({ name }) => name).join(", ")}.
        </p>
      )}
      <ValuesTable
        title={title}
        series={series}
        records={records}
        selectedId={selected?.series.biomarker_id}
      />
    </article>
  );
}

function dateOf(record: StudyRef): string {
  return record.study_date ? formatStudyDate(record.study_date) : "Sin fecha";
}

function strokeClass(line: OverviewLine, selected: boolean): string {
  if (line.outOfRange) return "stroke-destructive";
  return selected ? "stroke-primary" : "stroke-muted-foreground/60";
}

function dotClass(point: EvolutionPoint, selected: boolean): string {
  if (isOutOfRange(point.level)) return "bg-destructive";
  return selected ? "bg-primary" : "bg-muted-foreground";
}

const TAG =
  "pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-[34px] rounded-sm border bg-card px-1.5 py-0.5 text-sm leading-tight font-semibold whitespace-nowrap";

function ValueTag({ point, x, y }: { point: EvolutionPoint; x: number; y: number }) {
  return (
    <span
      aria-hidden
      className={cn(
        TAG,
        isOutOfRange(point.level)
          ? "border-destructive text-destructive"
          : "border-primary text-primary",
      )}
      style={{ left: `${x}%`, top: y }}
    >
      {valueWithLevel(point)}
    </span>
  );
}

function HoverTag({ line, index }: { line: OverviewLine; index: number }) {
  const located = line.points[index];
  if (!located) return null;
  return (
    <span
      aria-hidden
      className={cn(TAG, "z-30 border-border")}
      style={{ left: `${located.x}%`, top: located.y }}
    >
      {line.series.name}: {valueWithLevel(located.point)} {line.series.unit}
    </span>
  );
}

/** Los mismos datos en una tabla, con los valores reales. */
function ValuesTable({ title, series, records, selectedId }: Props & { selectedId?: string }) {
  const scroller = useScrollToNewest(records.length);
  return (
    <div ref={scroller} className="overflow-x-auto rounded-md border border-border-subtle">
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
