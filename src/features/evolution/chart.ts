import { isOutOfRange, levelLabel } from "@/features/studies/level";

import type { EvolutionPoint, EvolutionSeries } from "./types";

/** Cuentas de los gráficos, sin nada de React. La posición horizontal va en porcentaje. */

function decimalsFor(value: number): number {
  const size = Math.abs(value);
  if (size >= 100) return 1;
  return size >= 1 ? 2 : 3;
}

export function formatValue(value: number): string {
  return new Intl.NumberFormat("es-AR", {
    maximumFractionDigits: decimalsFor(value),
    useGrouping: "always",
  }).format(value);
}

/** Con signo: "+7" o "-0,02". */
export function formatChange(change: number): string {
  return new Intl.NumberFormat("es-AR", {
    maximumFractionDigits: decimalsFor(change),
    signDisplay: "exceptZero",
    useGrouping: "always",
  }).format(change);
}

/** "97" o "212 Alto": lo que está fuera de referencia siempre se dice con palabras. */
export function valueWithLevel({ value, level }: EvolutionPoint): string {
  return isOutOfRange(level) ? `${formatValue(value)} ${levelLabel(level)}` : formatValue(value);
}

export function formatRange(low: number | null, high: number | null): string {
  if (low !== null && high !== null) return `${formatValue(low)} a ${formatValue(high)}`;
  if (high !== null) return `hasta ${formatValue(high)}`;
  if (low !== null) return `mayor de ${formatValue(low)}`;
  return "sin referencia";
}

export type Latest = {
  /** Como se escribe al lado del nombre: "97" o "212 Alto". */
  text: string;
  value: string;
  unit: string;
  label: string;
  outOfRange: boolean;
};

/** El resultado más nuevo, aunque sea uno que no se puede graficar, como "< 0,10". */
export function latestOf({ points, hidden, unit }: EvolutionSeries): Latest {
  const last = points.at(-1);
  const newest = hidden
    .filter(({ study_date }) => !last || study_date > last.study_date)
    .sort((a, b) => a.study_date.localeCompare(b.study_date))
    .at(-1);
  if (newest || !last) {
    const value = newest?.value_printed ?? "";
    return {
      text: value,
      value,
      unit: newest?.unit_printed ?? "",
      label: "Sin clasificar",
      outOfRange: false,
    };
  }
  return {
    text: valueWithLevel(last),
    value: formatValue(last.value),
    unit,
    label: levelLabel(last.level),
    outOfRange: isOutOfRange(last.level),
  };
}

/** Centro de la columna de un estudio, en porcentaje del ancho. */
export function columnCenter(index: number, count: number): number {
  return ((index + 0.5) / count) * 100;
}

type Position = { x: number; y: number };

/** Línea que une los puntos. Donde falta un valor sigue hasta el próximo. */
export function linePath(points: Position[]): string {
  return points.map(({ x, y }, index) => `${index ? "L" : "M"}${x} ${y}`).join("");
}

// ---- Un análisis solo, en su unidad ----

export const DETAIL_HEIGHT = 200;

export function detailChart(points: EvolutionPoint[]) {
  const all = points
    .flatMap((point) => [point.value, point.ref_low, point.ref_high])
    .filter((value) => value !== null);
  const min = Math.min(...all);
  const max = Math.max(...all);
  const margin = (max - min) * 0.12 || Math.abs(max) * 0.1 || 1;
  // Un valor bajo lleva su texto debajo del punto: necesita más lugar.
  const bottom = min - margin * (points.some((point) => point.level === "low") ? 3 : 1);
  const top = max + margin * 1.6;
  const y = (value: number) =>
    DETAIL_HEIGHT - 4 - ((value - bottom) / (top - bottom)) * (DETAIL_HEIGHT - 22);

  let limits = "";
  points.forEach(({ ref_low, ref_high }, index) => {
    const start = (index / points.length) * 100;
    const end = ((index + 1) / points.length) * 100;
    if (ref_high !== null) limits += `M${start} ${y(ref_high)}H${end}`;
    if (ref_low !== null) limits += `M${start} ${y(ref_low)}H${end}`;
  });
  const positions = points.map(({ value }, index) => ({
    x: columnCenter(index, points.length),
    y: y(value),
  }));
  return { y, limits, positions, line: linePath(positions) };
}

// ---- Todos los análisis juntos, cada uno según su referencia ----

/**
 * Lugar de un valor respecto de su referencia: 0 es el mínimo y 1 el máximo. Todo lo normal cae
 * entre 0 y 1. `null` si el estudio no trae la referencia.
 */
export function relativePosition({ value, ref_low, ref_high }: EvolutionPoint): number | null {
  if (ref_low !== null && ref_high !== null) {
    if (ref_high > ref_low) return compress((value - ref_low) / (ref_high - ref_low));
    return value === ref_low ? 0.5 : compress(value < ref_low ? -1 : 2);
  }
  // "Hasta 200": el piso es cero.
  if (ref_high !== null) return ref_high > 0 ? compress(Math.max(0, value / ref_high)) : null;
  // "Mayor de 40": no hay techo, así que se acerca a 1 sin llegar nunca.
  if (ref_low !== null) return value > 0 ? compress(1 - ref_low / value) : null;
  return null;
}

const OUTSIDE = 0.75;

/** Achica las distancias fuera de la franja, para que un valor muy alto no aplaste al resto. */
function compress(position: number): number {
  const shrink = (distance: number) => OUTSIDE * (1 - Math.exp(-distance / OUTSIDE));
  if (position > 1) return 1 + shrink(position - 1);
  if (position < 0) return -shrink(-position);
  return position;
}

const LABEL_HEIGHT = 26;
const MIN_OVERVIEW_HEIGHT = 320;
/** Lugar para el valor que se escribe encima del punto más alto. */
const VALUE_HEIGHT = 30;

export type OverviewLine = {
  series: EvolutionSeries;
  latest: Latest;
  points: (Position & { point: EvolutionPoint })[];
  path: string;
  /** Altura de la etiqueta con el nombre: cerca del final de la línea, sin taparse con otras. */
  labelY: number;
  /** Línea fina que une el último punto con su etiqueta. */
  leader: string;
};

export function overviewChart(series: EvolutionSeries[], studyIds: string[]) {
  const height = Math.max(MIN_OVERVIEW_HEIGHT, series.length * LABEL_HEIGHT + 20);
  const placed = series
    .map((one) => ({
      series: one,
      points: one.points.flatMap((point) => {
        const position = relativePosition(point);
        return position === null ? [] : [{ point, position }];
      }),
    }))
    .filter(({ points }) => points.length > 0);
  const positions = placed.flatMap(({ points }) => points.map(({ position }) => position));
  const bottom = Math.min(-0.12, ...positions) - 0.08;
  const top = Math.max(1.12, ...positions) + 0.1;
  const y = (position: number) =>
    height - 6 - ((position - bottom) / (top - bottom)) * (height - 6 - VALUE_HEIGHT);

  const lines = placed.map(({ series: one, points }): OverviewLine => {
    const located = points.map(({ point, position }) => ({
      point,
      x: columnCenter(studyIds.indexOf(point.record_id), studyIds.length),
      y: y(position),
    }));
    return {
      series: one,
      latest: latestOf(one),
      points: located,
      path: linePath(located),
      labelY: located.at(-1)?.y ?? 0,
      leader: "",
    };
  });
  spreadLabels(lines, height);
  for (const line of lines) {
    const last = line.points.at(-1);
    if (last) line.leader = linePath([last, { x: 100, y: line.labelY }]);
  }
  return { height, maximumY: y(1), minimumY: y(0), lines };
}

/** Separa las etiquetas: primero las empuja hacia abajo y después, si no entran, hacia arriba. */
function spreadLabels(lines: OverviewLine[], height: number) {
  const ordered = [...lines].sort((a, b) => a.labelY - b.labelY);
  let previous = LABEL_HEIGHT / 2 - LABEL_HEIGHT;
  for (const line of ordered) {
    line.labelY = Math.max(line.labelY, previous + LABEL_HEIGHT);
    previous = line.labelY;
  }
  let limit = height - LABEL_HEIGHT / 2;
  for (const line of ordered.reverse()) {
    line.labelY = Math.min(line.labelY, limit);
    limit = line.labelY - LABEL_HEIGHT;
  }
}
