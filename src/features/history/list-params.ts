import type { SortOrder } from "@/components/sort-header";
import type { StudySort } from "@/features/studies/api";

/** El orden y la página de la lista van en la dirección, para volver al mismo lugar. */

export type ListParams = { sort: StudySort; order: SortOrder; page: number };

const NAMES: Record<StudySort, string> = {
  study_date: "fecha",
  laboratory: "laboratorio",
  out_of_range_count: "fuera-de-referencia",
  created_at: "subido",
  status: "estado",
  deleted_at: "eliminado",
};
const SORTS = Object.keys(NAMES) as StudySort[];

export function readListParams(params: URLSearchParams): ListParams {
  const page = Number(params.get("pagina"));
  return {
    sort: SORTS.find((sort) => NAMES[sort] === params.get("orden")) ?? "study_date",
    order: params.get("sentido") === "asc" ? "asc" : "desc",
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

export function writeListParams(current: URLSearchParams, { sort, order, page }: ListParams) {
  const next = new URLSearchParams(current);
  next.set("orden", NAMES[sort]);
  next.set("sentido", order);
  next.set("pagina", String(page));
  return next;
}

/** Tocar la misma columna invierte el orden. Una nueva arranca por lo que más se suele buscar. */
export function sortBy(current: ListParams, sort: StudySort): ListParams {
  if (sort === current.sort) {
    return { sort, order: current.order === "asc" ? "desc" : "asc", page: 1 };
  }
  return { sort, order: sort === "laboratory" || sort === "status" ? "asc" : "desc", page: 1 };
}
