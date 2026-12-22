import type { Role } from "@/features/auth/types";

import type { StatusFilter, UserFilters } from "./types";

/*
 * Los filtros viven en la URL (`?q=ana&rol=admin&estado=inactivos&pagina=2`): sobreviven a una
 * recarga y el botón Atrás vuelve al listado tal como estaba.
 */

const ROLE_PARAM: Record<string, Role> = { admin: "admin", usuario: "user" };
const STATUS_PARAM: Record<string, StatusFilter> = { activos: "active", inactivos: "inactive" };

export function filtersFromParams(params: URLSearchParams): UserFilters {
  const page = Number(params.get("pagina"));
  return {
    q: params.get("q") ?? "",
    role: ROLE_PARAM[params.get("rol") ?? ""] ?? null,
    status: STATUS_PARAM[params.get("estado") ?? ""] ?? null,
    page: Number.isInteger(page) && page > 1 ? page : 1,
  };
}

function keyOf<T>(map: Record<string, T>, value: T | null): string | undefined {
  return Object.keys(map).find((key) => map[key] === value);
}

export function paramsFromFilters(filters: UserFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.q.trim()) params.set("q", filters.q.trim());
  const role = keyOf(ROLE_PARAM, filters.role);
  if (role) params.set("rol", role);
  const status = keyOf(STATUS_PARAM, filters.status);
  if (status) params.set("estado", status);
  if (filters.page > 1) params.set("pagina", String(filters.page));
  return params;
}

export function hasActiveFilters(filters: UserFilters): boolean {
  return Boolean(filters.q.trim() || filters.role || filters.status);
}
