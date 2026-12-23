import { describe, expect, it } from "vitest";

import {
  detectDecimalMark,
  formatNumber,
  hasTwoReadings,
  parseReference,
  parseValue,
} from "./lab-values";

describe("parseValue", () => {
  it.each([
    ["97", 97],
    ["0,92", 0.92],
    ["0.950", 0.95],
    ["6.800", 6800],
    ["1,234", 1.234],
    ["1.234,5", 1234.5],
    ["1,234.5", 1234.5],
    ["4.850.000", 4850000],
    [" * 212 (H) ", 212],
    ["43,8 %", 43.8],
    ["-2,5", -2.5],
    ["−2,5", -2.5],
  ])("%s", (printed, expected) => expect(parseValue(printed, null)).toBe(expected));

  it.each(["", "< 0,5", "Negativo", "9O", "12 a 15", "1".repeat(20)])(
    "no inventa un número para %j",
    (printed) => expect(parseValue(printed, null)).toBeNull(),
  );

  it("usa el separador decimal del informe si el número admite dos lecturas", () => {
    const mark = detectDecimalMark(["0.95", "70 - 110", null, "1.280"]);
    expect(mark).toBe(".");
    expect(parseValue("1.280", mark)).toBe(1.28);
    expect(detectDecimalMark(["0.95", "0,95"])).toBeNull();
  });

  it("reconoce los números con dos lecturas", () => {
    expect(["6.800", "1,234"].every(hasTwoReadings)).toBe(true);
    expect(["6800", "6,8", "0.950", "4.850.000", "Negativo"].some(hasTwoReadings)).toBe(false);
  });
});

describe("parseReference", () => {
  it.each([
    ["70 a 100", "mg/dL", 70, 100],
    ["4,50 – 5,90", "", 4.5, 5.9],
    ["4 - 10 10^3/µL", "10^3/µL", 4, 10],
    ["Hasta 200", "", null, 200],
    ["< 0,30", "", null, 0.3],
    ["Máximo 5", "", null, 5],
    ["Mayor de 40", "", 40, null],
    [">= 30", "", 30, null],
    ["", "", null, null],
    ["Negativo", "", null, null],
    ["100 - 70", "", null, null],
    ["H: 0,70 - 1,20 / M: 0,50 - 0,90", "", null, null],
  ])("%s", (printed, unit, low, high) =>
    expect(parseReference(printed, unit, null)).toEqual({ low, high }),
  );
});

it("muestra los números sin separador de miles", () => {
  expect(formatNumber(6800)).toBe("6800");
  expect(formatNumber(1.234)).toBe("1,234");
});
