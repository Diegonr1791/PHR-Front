import { describe, expect, it } from "vitest";

import {
  DETAIL_HEIGHT,
  detailChart,
  formatChange,
  formatRange,
  formatValue,
  overviewChart,
  relativePosition,
} from "./chart";
import { makePoint, makeSeries } from "./test-data";

const position = (value: number, ref_low: number | null, ref_high: number | null) =>
  relativePosition(makePoint({ value, ref_low, ref_high }));

describe("relativePosition", () => {
  it("ubica lo normal entre el mínimo y el máximo, con cualquier tipo de referencia", () => {
    expect(position(85, 70, 100)).toBe(0.5);
    expect(position(100, null, 200)).toBe(0.5);
    expect(position(0, null, 200)).toBe(0);
    expect(position(40, 40, null)).toBe(0);
    expect(position(500, 40, null)).toBeLessThan(1);
  });

  it("ubica lo que está fuera de referencia afuera de la franja, en orden y sin escaparse", () => {
    const [high, veryHigh] = [position(110, 70, 100)!, position(10_000, 70, 100)!];
    expect(high).toBeGreaterThan(1);
    expect(veryHigh).toBeGreaterThan(high);
    expect(veryHigh).toBeLessThanOrEqual(1.75);
    expect(position(60, 70, 100)).toBeLessThan(0);
    expect(position(38, 40, null)).toBeLessThan(0);
    expect(position(6, 5, 5)).toBeGreaterThan(1);
  });

  it("no ubica un valor sin referencia", () => expect(position(85, null, null)).toBeNull());
});

describe("overviewChart", () => {
  it("no encima los nombres ni los saca del gráfico", () => {
    const series = Array.from({ length: 20 }, (_, index) =>
      makeSeries({ biomarker_id: `b${index}`, points: [makePoint({ value: 85 })] }),
    );
    const { lines, height } = overviewChart(series, ["estudio-1"]);
    const labels = lines.map((line) => line.labelY).sort((a, b) => a - b);
    labels.slice(1).forEach((y, index) => expect(y - labels[index]!).toBeGreaterThanOrEqual(25.99));
    expect(labels[0]).toBeGreaterThanOrEqual(0);
    expect(labels.at(-1)).toBeLessThanOrEqual(height);
  });

  it("deja lugar para escribir el valor encima del punto más alto", () => {
    const series = [makeSeries({ points: [makePoint({ value: 10_000, level: "high" })] })];
    const { lines } = overviewChart(series, ["estudio-1"]);
    expect(lines[0]!.points[0]!.y).toBeGreaterThanOrEqual(28);
  });

  it("deja afuera los análisis que no se pueden ubicar", () => {
    const series = [makeSeries({ points: [makePoint({ ref_low: null, ref_high: null })] })];
    expect(overviewChart(series, ["estudio-1"]).lines).toEqual([]);
  });
});

it("detailChart deja todo adentro aunque haya un solo valor y sin referencia", () => {
  const { positions, limits } = detailChart([
    makePoint({ value: 0, ref_low: null, ref_high: null }),
  ]);
  expect(limits).toBe("");
  expect(positions[0]!.x).toBe(50);
  expect(positions[0]!.y).toBeGreaterThan(0);
  expect(positions[0]!.y).toBeLessThan(DETAIL_HEIGHT);
});

it("escribe los números como se usan acá", () => {
  expect(formatValue(6800)).toBe("6.800");
  expect(formatValue(0.921)).toBe("0,921");
  expect(formatValue(4.12345)).toBe("4,12");
  expect(formatChange(7)).toBe("+7");
  expect(formatChange(-0.02)).toBe("-0,02");
  expect(formatChange(0)).toBe("0");
  expect(formatRange(0.7, 1.2)).toBe("0,7 a 1,2");
  expect(formatRange(null, 200)).toBe("hasta 200");
  expect(formatRange(40, null)).toBe("mayor de 40");
});
