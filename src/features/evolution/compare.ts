import type { Biomarker, StudyDetail, StudyResult } from "@/features/studies/types";

export type ComparisonRow = {
  key: string;
  name: string;
  older: StudyResult | undefined;
  newer: StudyResult | undefined;
  /** Diferencia entre los dos valores, si son números en la misma unidad. */
  change: number | null;
  differentUnit: boolean;
};

/** El mismo análisis, o el mismo nombre impreso si no está en el catálogo. */
function matchKey({ biomarker_id, name_printed }: StudyResult): string {
  return biomarker_id ?? name_printed.trim().toLowerCase();
}

function unitOf({ unit_printed }: StudyResult): string {
  return (unit_printed ?? "").toLowerCase().replace(/\s/g, "");
}

/** Une los valores de dos estudios, en el orden del catálogo y con lo no reconocido al final. */
export function compareStudies(
  older: StudyDetail,
  newer: StudyDetail,
  catalog: Biomarker[],
): ComparisonRow[] {
  const olderResults = new Map(older.results.map((result) => [matchKey(result), result]));
  const newerResults = new Map(newer.results.map((result) => [matchKey(result), result]));
  const used = new Set([...newerResults.keys(), ...olderResults.keys()]);
  const known = catalog.filter(({ id }) => used.has(id));
  const names = new Map(known.map(({ id, name }) => [id, name]));
  const keys = [...names.keys(), ...[...used].filter((key) => !names.has(key))];

  return keys.map((key) => {
    const before = olderResults.get(key);
    const after = newerResults.get(key);
    const numeric =
      before && after && before.value_numeric !== null && after.value_numeric !== null;
    const sameUnit = before && after && unitOf(before) === unitOf(after);
    return {
      key,
      name: names.get(key) ?? after?.name_printed ?? before?.name_printed ?? "",
      older: before,
      newer: after,
      change: numeric && sameUnit ? (after.value_numeric ?? 0) - (before.value_numeric ?? 0) : null,
      differentUnit: Boolean(numeric && !sameUnit),
    };
  });
}
