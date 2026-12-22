import type { AuthProvider, Role } from "@/features/auth/types";

import type { AuditEntry } from "./types";

export const ROLE_LABEL: Record<Role, string> = { admin: "Admin", user: "Usuario" };

const dateFormat = new Intl.DateTimeFormat("es-AR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

const dateTimeFormat = new Intl.DateTimeFormat("es-AR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}

export function formatDateTime(iso: string): string {
  return dateTimeFormat.format(new Date(iso)).replace(",", "");
}

export const PROVIDER_LONG_LABEL: Record<AuthProvider, string> = {
  local: "Email y contraseña",
  google: "Google",
  both: "Email y Google",
};

export const ACTION_LABEL: Record<AuditEntry["action"], string> = {
  "user.update": "Editó los datos",
  "user.deactivate": "Desactivó la cuenta",
  "user.reactivate": "Reactivó la cuenta",
  "user.temp_password": "Asignó una contraseña temporal",
};

const FIELD_LABEL: Record<string, string> = {
  full_name: "Nombre",
  email: "Email",
  role: "Rol",
};

function valueLabel(field: string, value: unknown): string {
  if (field === "role" && (value === "admin" || value === "user")) return ROLE_LABEL[value];
  return typeof value === "string" ? value : "—";
}

/** "Email: viejo@x.com → nuevo@x.com", un cambio por línea. */
export function changeLines(changes: AuditEntry["changes"]): string[] {
  if (!changes) return [];
  return Object.entries(changes).map(
    ([field, { old, new: next }]) =>
      `${FIELD_LABEL[field] ?? field}: ${valueLabel(field, old)} → ${valueLabel(field, next)}`,
  );
}
