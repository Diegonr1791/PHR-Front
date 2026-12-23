import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";

import { SeriesDetail } from "./series-detail";
import { makePoint, makeSeries } from "./test-data";
import type { HiddenValue } from "./types";

const HIDDEN: HiddenValue = {
  record_id: "estudio-9",
  study_date: "2026-08-01",
  value_printed: "< 0,10",
  unit_printed: "mg/dL",
  reason: "not_numeric",
};

function renderCard(hidden: HiddenValue) {
  const series = makeSeries({
    points: [makePoint({ value: 212, level: "high" })],
    hidden: [hidden],
  });
  render(<SeriesDetail series={[series]} current={series} records={[]} onSelect={() => {}} />, {
    wrapper: MemoryRouter,
  });
  return screen.getByRole("article");
}

describe("SeriesDetail", () => {
  it("arriba muestra el resultado más nuevo aunque no se pueda graficar", () => {
    const card = renderCard(HIDDEN);
    expect(card).toHaveTextContent(/< 0,10 mg\/dL Sin clasificar/);
    expect(card).toHaveTextContent("No están en el gráfico porque no son un número:");
    expect(screen.getByRole("link", { name: "Estudio del 01/08/2026" })).toHaveAttribute(
      "href",
      "/estudios/estudio-9",
    );
  });

  it("si lo que no se puede graficar es más viejo, arriba va el último valor", () => {
    expect(renderCard({ ...HIDDEN, study_date: "2020-08-01" })).toHaveTextContent(
      /212 mg\/dL Alto/,
    );
  });
});
