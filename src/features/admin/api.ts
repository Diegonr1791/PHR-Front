import { api } from "@/lib/api";

import type { AdminUserDetail, AdminUserRow, Page, UserFilters } from "./types";

export const PAGE_SIZE = 20;

export async function listUsers(filters: UserFilters): Promise<Page<AdminUserRow>> {
  const { data } = await api.get<Page<AdminUserRow>>("/v1/admin/users", {
    params: {
      q: filters.q.trim() || undefined,
      role: filters.role ?? undefined,
      status: filters.status ?? undefined,
      page: filters.page,
      page_size: PAGE_SIZE,
    },
  });
  return data;
}

/** Baja lógica: la cuenta no puede entrar y se cierran sus sesiones. Nada se borra. */
export async function deactivateUser(id: string): Promise<AdminUserDetail> {
  const { data } = await api.post<AdminUserDetail>(`/v1/admin/users/${id}/deactivate`);
  return data;
}

export async function reactivateUser(id: string): Promise<AdminUserDetail> {
  const { data } = await api.post<AdminUserDetail>(`/v1/admin/users/${id}/reactivate`);
  return data;
}
