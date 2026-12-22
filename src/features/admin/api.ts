import { api } from "@/lib/api";

import type {
  AdminUserDetail,
  AdminUserRow,
  AdminUserUpdateInput,
  AuditEntry,
  Page,
  UserFilters,
} from "./types";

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

export const AUDIT_PAGE_SIZE = 20;

export async function getUser(id: string): Promise<AdminUserDetail> {
  const { data } = await api.get<AdminUserDetail>(`/v1/admin/users/${id}`);
  return data;
}

export async function getUserAudit(id: string, page: number): Promise<Page<AuditEntry>> {
  const { data } = await api.get<Page<AuditEntry>>(`/v1/admin/users/${id}/audit`, {
    params: { page, page_size: AUDIT_PAGE_SIZE },
  });
  return data;
}

export async function updateUser(
  id: string,
  input: AdminUserUpdateInput,
): Promise<AdminUserDetail> {
  const { data } = await api.patch<AdminUserDetail>(`/v1/admin/users/${id}`, input);
  return data;
}

/** La API devuelve la contraseña una sola vez: nunca se guarda en el cache ni en el navegador. */
export async function setTemporaryPassword(id: string): Promise<string> {
  const { data } = await api.post<{ temporary_password: string }>(
    `/v1/admin/users/${id}/temp-password`,
  );
  return data.temporary_password;
}
