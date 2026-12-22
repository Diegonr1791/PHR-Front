import type { AuthProvider, Role } from "@/features/auth/types";

/** Una fila de `GET /v1/admin/users`. */
export type AdminUserRow = {
  id: string;
  full_name: string;
  email: string;
  auth_provider: AuthProvider;
  role: Role;
  is_active: boolean;
  created_at: string;
  studies_count: number;
};

export type UserRef = { id: string; full_name: string };

/** `GET /v1/admin/users/{id}` y la respuesta de las acciones. */
export type AdminUserDetail = AdminUserRow & {
  avatar_url: string | null;
  has_password: boolean;
  must_change_password: boolean;
  consent_accepted_at: string | null;
  terms_version: string | null;
  deactivated_at: string | null;
  deactivated_by: UserRef | null;
};

export type Page<T> = { items: T[]; total: number; page: number; page_size: number };

export type StatusFilter = "active" | "inactive";

export type UserFilters = {
  q: string;
  role: Role | null;
  status: StatusFilter | null;
  page: number;
};

export type AuditAction =
  "user.update" | "user.deactivate" | "user.reactivate" | "user.temp_password";

/** Una acción de un admin sobre la cuenta. `admin` es null si esa cuenta ya no existe. */
export type AuditEntry = {
  id: string;
  created_at: string;
  action: AuditAction;
  admin: UserRef | null;
  changes: Record<string, { old: unknown; new: unknown }> | null;
};

export type AdminUserUpdateInput = Partial<{ full_name: string; email: string; role: Role }>;
