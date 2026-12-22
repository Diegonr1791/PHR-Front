import { useEffect, useId, useState } from "react";
import { useSearchParams } from "react-router";

import { PageHeader } from "@/components/page-header";
import { ErrorState, LoadingState } from "@/components/page-status";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { UserAvatar } from "@/components/user-avatar";
import type { AuthProvider, Role } from "@/features/auth/types";
import { useSession } from "@/features/auth/use-session";
import { getErrorMessage } from "@/lib/api-error";
import { cn } from "@/lib/utils";

import { PAGE_SIZE } from "./api";
import type { AdminUserRow, StatusFilter, UserFilters } from "./types";
import { useAdminUsers, useSetUserActive } from "./use-admin-users";
import { filtersFromParams, hasActiveFilters, paramsFromFilters } from "./user-filters";

const SEARCH_DELAY_MS = 300;

const PROVIDER_LABEL: Record<AuthProvider, string> = {
  local: "Email",
  google: "Google",
  both: "Ambos",
};

const ROLE_LABEL: Record<Role, string> = { admin: "Admin", user: "Usuario" };

const dateFormat = new Intl.DateTimeFormat("es-AR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

export function AdminUsersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = filtersFromParams(searchParams);
  const users = useAdminUsers(filters);

  const setFilters = (changes: Partial<UserFilters>) => {
    // Cualquier cambio de filtro vuelve a la primera página, salvo que se cambie la página.
    const next = { ...filters, page: 1, ...changes };
    setSearchParams(paramsFromFilters(next), { replace: !("page" in changes) });
  };

  const filtered = hasActiveFilters(filters);
  const total = users.data?.total;
  const summary =
    total === undefined
      ? ""
      : filtered
        ? `${countLabel(total)} con estos filtros. `
        : `${countLabel(total)} en total. `;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Usuarios"
        description={`${summary}Ves datos de cuenta, nunca estudios ni archivos.`}
      />
      <Filters filters={filters} onChange={setFilters} />
      {users.isPending ? (
        <LoadingState label="Cargando usuarios…" />
      ) : users.isError ? (
        <ErrorState message={getErrorMessage(users.error)} onRetry={() => void users.refetch()} />
      ) : users.data.items.length === 0 ? (
        <EmptyState filtered={filtered} onClear={() => setSearchParams({}, { replace: true })} />
      ) : (
        <>
          <UsersTable rows={users.data.items} />
          <Pagination
            page={users.data.page}
            total={users.data.total}
            loading={users.isPlaceholderData}
            onPage={(page) => setFilters({ page })}
          />
        </>
      )}
    </div>
  );
}

function countLabel(total: number): string {
  return total === 1 ? "1 cuenta" : `${total} cuentas`;
}

function Filters({
  filters,
  onChange,
}: {
  filters: UserFilters;
  onChange: (changes: Partial<UserFilters>) => void;
}) {
  const id = useId();
  // El texto se edita localmente y llega a la URL (y a la API) después de una pausa al tipear.
  const [query, setQuery] = useState(filters.q);

  useEffect(() => {
    if (query.trim() === filters.q.trim()) return;
    const timer = window.setTimeout(() => onChange({ q: query }), SEARCH_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [query, filters.q, onChange]);

  // Si la URL cambia desde afuera (Atrás, Limpiar filtros), el campo la acompaña.
  const [syncedQuery, setSyncedQuery] = useState(filters.q);
  if (filters.q !== syncedQuery) {
    setSyncedQuery(filters.q);
    if (query.trim() !== filters.q.trim()) setQuery(filters.q);
  }

  return (
    <div className="flex items-end gap-3">
      <div className="flex w-[360px] flex-col gap-1.5">
        <label htmlFor={`${id}-q`} className="text-sm font-semibold">
          Buscar
        </label>
        <Input
          id={`${id}-q`}
          type="search"
          placeholder="Nombre o email"
          className="h-10"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <div className="flex w-40 flex-col gap-1.5">
        <label htmlFor={`${id}-role`} className="text-sm font-semibold">
          Rol
        </label>
        <Select
          id={`${id}-role`}
          value={filters.role ?? ""}
          onChange={(event) => onChange({ role: (event.target.value || null) as Role | null })}
        >
          <option value="">Todos</option>
          <option value="admin">Admin</option>
          <option value="user">Usuario</option>
        </Select>
      </div>
      <div className="flex w-40 flex-col gap-1.5">
        <label htmlFor={`${id}-status`} className="text-sm font-semibold">
          Estado
        </label>
        <Select
          id={`${id}-status`}
          value={filters.status ?? ""}
          onChange={(event) =>
            onChange({ status: (event.target.value || null) as StatusFilter | null })
          }
        >
          <option value="">Todos</option>
          <option value="active">Activos</option>
          <option value="inactive">Inactivos</option>
        </Select>
      </div>
    </div>
  );
}

function UsersTable({ rows }: { rows: AdminUserRow[] }) {
  const { data: me } = useSession();
  const setActive = useSetUserActive();
  const pendingId = setActive.isPending ? setActive.variables.id : null;

  return (
    <div className="flex flex-col gap-3">
      {setActive.isError && <Alert>{getErrorMessage(setActive.error)}</Alert>}
      <div className="overflow-clip rounded-lg border border-border bg-card">
        <table className="w-full text-sm">
          <thead className="bg-surface text-left text-[13px] text-muted-foreground">
            <tr>
              <th scope="col" className="w-[26%] px-4 py-3 font-semibold">
                Nombre
              </th>
              <th scope="col" className="w-[26%] px-4 py-3 font-semibold">
                Email
              </th>
              <th scope="col" className="w-[10%] px-4 py-3 font-semibold">
                Ingreso
              </th>
              <th scope="col" className="w-[11%] px-4 py-3 font-semibold">
                Rol
              </th>
              <th scope="col" className="w-[15%] px-4 py-3 font-semibold">
                Estado
              </th>
              <th scope="col" className="w-[12%] px-4 py-3 font-semibold">
                Alta
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <UserRow
                key={row.id}
                row={row}
                isSelf={row.id === me?.id}
                pending={pendingId === row.id}
                onToggle={(active) => setActive.mutate({ id: row.id, active })}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function UserRow({
  row,
  isSelf,
  pending,
  onToggle,
}: {
  row: AdminUserRow;
  isSelf: boolean;
  pending: boolean;
  onToggle: (active: boolean) => void;
}) {
  const hintId = useId();
  const statusLabel = row.is_active ? "Activa" : "Inactiva";

  return (
    <tr className="border-t border-border-subtle">
      <th scope="row" className="px-4 py-3 text-left font-semibold">
        <span className="flex items-center gap-2.5">
          <UserAvatar user={{ full_name: row.full_name, avatar_url: null }} />
          <span className="truncate">{row.full_name}</span>
          {isSelf && <span className="font-normal text-muted-foreground">(vos)</span>}
        </span>
      </th>
      <td className="truncate px-4 py-3 text-muted-foreground">{row.email}</td>
      <td className="px-4 py-3">{PROVIDER_LABEL[row.auth_provider]}</td>
      <td className="px-4 py-3">
        <span
          className={cn(
            "inline-block rounded-md border px-2 py-px text-xs font-semibold whitespace-nowrap",
            row.role === "admin"
              ? "border-primary bg-primary-tint text-primary"
              : "border-muted-foreground text-muted-foreground",
          )}
        >
          {ROLE_LABEL[row.role]}
        </span>
      </td>
      <td className="px-4 py-3">
        <span className="flex items-center gap-2.5">
          <Switch
            checked={row.is_active}
            onCheckedChange={onToggle}
            disabled={isSelf || pending}
            aria-label={`Cuenta activa: ${row.full_name}`}
            aria-describedby={isSelf ? hintId : undefined}
            title={isSelf ? "No podés desactivar tu propia cuenta" : undefined}
          />
          <span
            className={cn(
              "text-[13px] font-semibold",
              row.is_active ? "text-primary" : "text-muted-foreground",
            )}
          >
            {pending ? "Guardando…" : statusLabel}
          </span>
          {isSelf && (
            <span id={hintId} className="sr-only">
              No podés desactivar tu propia cuenta.
            </span>
          )}
        </span>
      </td>
      <td className="px-4 py-3 text-muted-foreground">
        {dateFormat.format(new Date(row.created_at))}
      </td>
    </tr>
  );
}

function EmptyState({ filtered, onClear }: { filtered: boolean; onClear: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-card px-6 py-14 text-center">
      <p className="font-serif text-xl font-semibold">
        {filtered ? "No hay cuentas con estos filtros" : "Todavía no hay cuentas"}
      </p>
      {filtered && (
        <Button variant="outline" onClick={onClear}>
          Limpiar filtros
        </Button>
      )}
    </div>
  );
}

function Pagination({
  page,
  total,
  loading,
  onPage,
}: {
  page: number;
  total: number;
  loading: boolean;
  onPage: (page: number) => void;
}) {
  const first = (page - 1) * PAGE_SIZE + 1;
  const last = Math.min(page * PAGE_SIZE, total);
  const lastPage = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <nav aria-label="Páginas" className="flex items-center justify-between text-sm">
      <span className="text-muted-foreground" aria-live="polite">
        {loading ? "Cargando…" : `Mostrando ${first} a ${last} de ${total}`}
      </span>
      <span className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1 || loading}
          onClick={() => onPage(page - 1)}
        >
          Anterior
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= lastPage || loading}
          onClick={() => onPage(page + 1)}
        >
          Siguiente
        </Button>
      </span>
    </nav>
  );
}
