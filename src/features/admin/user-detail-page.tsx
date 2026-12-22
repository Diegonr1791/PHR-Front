import { Check, Copy } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useLocation, useParams } from "react-router";

import { FormField } from "@/components/form-field";
import { ErrorState, LoadingState } from "@/components/page-status";
import { Pagination } from "@/components/pagination";
import { SuccessMessage } from "@/components/success-message";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { UserAvatar } from "@/components/user-avatar";
import type { Role } from "@/features/auth/types";
import { useSession } from "@/features/auth/use-session";
import { getApiError, getErrorMessage, getFieldErrors } from "@/lib/api-error";
import { cn } from "@/lib/utils";

import { AUDIT_PAGE_SIZE } from "./api";
import {
  ACTION_LABEL,
  PROVIDER_LONG_LABEL,
  ROLE_LABEL,
  changeLines,
  formatDate,
  formatDateTime,
} from "./format";
import type { AdminUserDetail, AdminUserUpdateInput } from "./types";
import {
  useAdminUser,
  useSetActive,
  useTemporaryPassword,
  useUpdateUser,
  useUserAudit,
} from "./use-admin-user";

const SELF_DEACTIVATE = "No podés desactivar tu propia cuenta.";
const SELF_ROLE = "No podés cambiar tu propio rol.";
const SELF_PASSWORD = "Tu contraseña la cambiás desde Mi perfil.";
const GOOGLE_ONLY = "Entra solo con Google: no tiene contraseña.";

export function AdminUserDetailPage() {
  const { userId = "" } = useParams();
  const user = useAdminUser(userId);

  if (user.isPending) return <LoadingState label="Cargando la cuenta…" />;
  if (user.isError) {
    const notFound = getApiError(user.error).code === "user_not_found";
    return (
      <div className="flex flex-col gap-6">
        <Breadcrumb current={notFound ? "No encontrada" : "Error"} />
        <ErrorState
          message={getErrorMessage(user.error)}
          onRetry={notFound ? undefined : () => void user.refetch()}
        />
      </div>
    );
  }
  return <UserDetail key={user.data.id} user={user.data} />;
}

function Breadcrumb({ current }: { current: string }) {
  const location = useLocation();
  const state: unknown = location.state;
  const fromSearch =
    state &&
    typeof state === "object" &&
    "fromSearch" in state &&
    typeof state.fromSearch === "string"
      ? state.fromSearch
      : "";

  return (
    <nav aria-label="Ruta" className="text-sm text-muted-foreground">
      <Link
        to={`/admin/usuarios${fromSearch}`}
        className="font-semibold text-primary underline-offset-4 hover:underline"
      >
        Usuarios
      </Link>{" "}
      <span aria-hidden>/</span> <span aria-current="page">{current}</span>
    </nav>
  );
}

function Badge({ children, tone }: { children: ReactNode; tone: "primary" | "muted" | "danger" }) {
  return (
    <span
      className={cn(
        "inline-block rounded-md border px-2 py-px text-xs font-semibold whitespace-nowrap",
        tone === "primary" && "border-primary text-primary",
        tone === "muted" && "border-muted-foreground text-muted-foreground",
        tone === "danger" && "border-destructive text-destructive",
      )}
    >
      {children}
    </span>
  );
}

function UserDetail({ user }: { user: AdminUserDetail }) {
  const { data: me } = useSession();
  const isSelf = user.id === me?.id;

  return (
    <div className="flex flex-col gap-7">
      <Breadcrumb current={user.full_name} />
      <Header user={user} isSelf={isSelf} />
      {!user.is_active && user.deactivated_at && (
        <Alert variant="warning" role="status">
          Cuenta desactivada el {formatDate(user.deactivated_at)}
          {user.deactivated_by ? ` por ${user.deactivated_by.full_name}` : ""}. No puede ingresar y
          sus sesiones se cerraron. Sus datos se conservan y la podés reactivar.
        </Alert>
      )}
      <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] items-start gap-6">
        <AccountForm user={user} isSelf={isSelf} />
        <Summary user={user} />
      </div>
      <History userId={user.id} createdAt={user.created_at} />
    </div>
  );
}

function Header({ user, isSelf }: { user: AdminUserDetail; isSelf: boolean }) {
  const setActive = useSetActive(user.id);
  const tempPassword = useTemporaryPassword(user.id);
  const [confirmingPassword, setConfirmingPassword] = useState(false);

  const passwordBlocked = isSelf ? SELF_PASSWORD : !user.has_password ? GOOGLE_ONLY : null;
  const actionError = setActive.error ?? tempPassword.error;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-6">
        <div className="flex items-center gap-4">
          <UserAvatar user={user} size="lg" />
          <div className="flex flex-col gap-1">
            <h1 className="text-[32px] leading-tight font-semibold">{user.full_name}</h1>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              {user.email}
              <Badge tone={user.role === "admin" ? "primary" : "muted"}>
                {ROLE_LABEL[user.role]}
              </Badge>
              <Badge tone={user.is_active ? "primary" : "danger"}>
                {user.is_active ? "Activa" : "Inactiva"}
              </Badge>
            </div>
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="h-10"
              disabled={passwordBlocked !== null || tempPassword.isPending}
              title={passwordBlocked ?? undefined}
              onClick={() => {
                tempPassword.reset();
                setConfirmingPassword(true);
              }}
            >
              Asignar contraseña temporal
            </Button>
            {user.is_active ? (
              <Button
                key="deactivate"
                variant="outline"
                className="h-10 border-destructive text-destructive hover:bg-destructive/5"
                disabled={isSelf || setActive.isPending}
                title={isSelf ? SELF_DEACTIVATE : undefined}
                onClick={() => setActive.mutate(false)}
              >
                {setActive.isPending ? "Desactivando…" : "Desactivar"}
              </Button>
            ) : (
              <Button
                key="reactivate"
                className="h-10"
                disabled={setActive.isPending}
                onClick={() => setActive.mutate(true)}
              >
                {setActive.isPending ? "Reactivando…" : "Reactivar"}
              </Button>
            )}
          </div>
          {(isSelf || passwordBlocked) && (
            <p className="text-[13px] text-muted-foreground">
              {isSelf ? `${SELF_DEACTIVATE} ${SELF_PASSWORD}` : passwordBlocked}
            </p>
          )}
        </div>
      </div>
      {actionError && <Alert>{getErrorMessage(actionError)}</Alert>}
      {confirmingPassword && !tempPassword.isSuccess && (
        <ConfirmTemporaryPassword
          name={user.full_name}
          pending={tempPassword.isPending}
          onConfirm={() => tempPassword.mutate()}
          onCancel={() => setConfirmingPassword(false)}
        />
      )}
      {tempPassword.isSuccess && (
        <TemporaryPasswordPanel
          password={tempPassword.data}
          onClose={() => {
            // Al cerrar, la contraseña se descarta: no se vuelve a mostrar.
            tempPassword.reset();
            setConfirmingPassword(false);
          }}
        />
      )}
    </div>
  );
}

function ConfirmTemporaryPassword({
  name,
  pending,
  onConfirm,
  onCancel,
}: {
  name: string;
  pending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <section
      aria-label="Confirmar contraseña temporal"
      className="flex items-center justify-between gap-4 rounded-lg border border-border bg-card px-5 py-4"
    >
      <p className="text-sm">
        La contraseña actual de <strong>{name}</strong> deja de servir y se cierran sus sesiones. Al
        ingresar con la temporal, va a tener que elegir una nueva.
      </p>
      <div className="flex shrink-0 gap-2">
        <Button variant="outline" size="sm" onClick={onCancel} disabled={pending}>
          Cancelar
        </Button>
        <Button size="sm" onClick={onConfirm} disabled={pending}>
          {pending ? "Generando…" : "Generar contraseña"}
        </Button>
      </div>
    </section>
  );
}

function TemporaryPasswordPanel({ password, onClose }: { password: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      setCopyFailed(false);
    } catch {
      setCopyFailed(true);
    }
  };

  return (
    <section
      aria-label="Contraseña temporal"
      className="flex flex-col gap-3 rounded-lg border border-primary bg-primary-tint px-5 py-4"
    >
      <p className="text-sm font-semibold">
        Copiala ahora: es la única vez que se muestra. Pasásela a la persona por un medio seguro.
      </p>
      <div className="flex items-center gap-3">
        <code className="rounded-md border border-border bg-card px-3 py-2 font-mono text-lg tracking-wider select-all">
          {password}
        </code>
        <Button variant="outline" size="sm" onClick={() => void copy()}>
          {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
          {copied ? "Copiada" : "Copiar"}
        </Button>
        <Button size="sm" onClick={onClose}>
          Listo
        </Button>
      </div>
      {copyFailed && (
        <p role="alert" className="text-[13px] text-destructive">
          No pudimos copiarla. Seleccionala y copiala a mano.
        </p>
      )}
    </section>
  );
}

type AccountErrors = Partial<Record<"full_name" | "email", string>>;

const NAME_REQUIRED = "Ingresá el nombre.";
const EMAIL_INVALID = "Ingresá un email válido.";
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function accountErrorsFrom(error: unknown): AccountErrors {
  const { code } = getApiError(error);
  if (code === "email_taken") return { email: "Ese email ya tiene una cuenta." };
  if (code !== "validation_error") return {};
  const result: AccountErrors = {};
  for (const { field } of getFieldErrors(error)) {
    if (field === "full_name") result.full_name = NAME_REQUIRED;
    if (field === "email") result.email = EMAIL_INVALID;
  }
  return result;
}

function AccountForm({ user, isSelf }: { user: AdminUserDetail; isSelf: boolean }) {
  const update = useUpdateUser(user.id);
  // Borrador del formulario: arranca con los datos guardados y se edita localmente.
  const [fullName, setFullName] = useState(user.full_name);
  const [email, setEmail] = useState(user.email);
  const [role, setRole] = useState<Role>(user.role);
  const [clientErrors, setClientErrors] = useState<AccountErrors>({});

  const serverErrors = update.error ? accountErrorsFrom(update.error) : {};
  const errors = { ...serverErrors, ...clientErrors };
  const generalError =
    update.error && Object.keys(serverErrors).length === 0 ? getErrorMessage(update.error) : null;

  const edit = (apply: () => void) => {
    apply();
    if (update.isSuccess) update.reset();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found: AccountErrors = {};
    if (!fullName.trim()) found.full_name = NAME_REQUIRED;
    if (!EMAIL_PATTERN.test(email.trim())) found.email = EMAIL_INVALID;
    setClientErrors(found);
    if (Object.keys(found).length > 0) return;

    const input: AdminUserUpdateInput = { full_name: fullName.trim(), email: email.trim() };
    if (!isSelf) input.role = role;
    update.mutate(input);
  };

  return (
    <section className="flex flex-col gap-[18px] rounded-lg border border-border bg-card p-7">
      <h2 className="text-xl font-semibold">Datos de la cuenta</h2>
      <form onSubmit={submit} noValidate className="flex flex-col gap-[18px]">
        {generalError && <Alert>{generalError}</Alert>}
        <FormField label="Nombre completo" error={errors.full_name}>
          <Input
            className="h-10"
            value={fullName}
            onChange={(event) => edit(() => setFullName(event.target.value))}
          />
        </FormField>
        <FormField label="Email" error={errors.email}>
          <Input
            type="email"
            className="h-10"
            value={email}
            onChange={(event) => edit(() => setEmail(event.target.value))}
          />
        </FormField>
        <FormField label="Rol" hint={isSelf ? SELF_ROLE : undefined}>
          <Select
            value={role}
            disabled={isSelf}
            onChange={(event) => edit(() => setRole(event.target.value as Role))}
          >
            <option value="user">Usuario</option>
            <option value="admin">Admin</option>
          </Select>
        </FormField>
        <div className="flex items-center gap-4">
          <Button type="submit" className="h-10" disabled={update.isPending}>
            {update.isPending ? "Guardando…" : "Guardar cambios"}
          </Button>
          {update.isSuccess && <SuccessMessage>Guardamos los cambios.</SuccessMessage>}
        </div>
      </form>
    </section>
  );
}

function Summary({ user }: { user: AdminUserDetail }) {
  return (
    <section className="flex flex-col gap-3.5 rounded-lg border border-border bg-card p-7 text-sm">
      <h2 className="text-xl font-semibold">Resumen</h2>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-2.5">
        <dt className="text-muted-foreground">Formas de ingreso</dt>
        <dd>{PROVIDER_LONG_LABEL[user.auth_provider]}</dd>
        <dt className="text-muted-foreground">Alta</dt>
        <dd>{formatDate(user.created_at)}</dd>
        <dt className="text-muted-foreground">Consentimiento</dt>
        <dd>
          {user.consent_accepted_at
            ? `Aceptado el ${formatDate(user.consent_accepted_at)}${
                user.terms_version ? ` · versión ${user.terms_version}` : ""
              }`
            : "Pendiente"}
        </dd>
        <dt className="text-muted-foreground">Contraseña temporal</dt>
        <dd>{user.must_change_password ? "Sí, todavía no la cambió" : "No"}</dd>
      </dl>
      <p className="text-[13px] text-muted-foreground">
        Como administrador no ves los estudios, archivos ni resúmenes de esta persona.
      </p>
    </section>
  );
}

function History({ userId, createdAt }: { userId: string; createdAt: string }) {
  const [page, setPage] = useState(1);
  const audit = useUserAudit(userId, page);

  let content: ReactNode;
  if (audit.isPending) {
    content = <p className="text-sm text-muted-foreground">Cargando el historial…</p>;
  } else if (audit.isError) {
    content = (
      <Alert>
        {getErrorMessage(audit.error)}{" "}
        <button
          type="button"
          className="font-semibold underline underline-offset-4"
          onClick={() => void audit.refetch()}
        >
          Reintentar
        </button>
      </Alert>
    );
  } else {
    const { items, total } = audit.data;
    // El alta no es una acción de un admin: se agrega al final del historial, en la última página.
    const isLastPage = page * AUDIT_PAGE_SIZE >= total;
    content = (
      <>
        <div className="overflow-clip rounded-lg border border-border bg-card">
          <table className="w-full text-sm">
            <thead className="bg-surface text-left text-[13px] text-muted-foreground">
              <tr>
                <th scope="col" className="w-[18%] px-4 py-3 font-semibold">
                  Fecha
                </th>
                <th scope="col" className="w-[16%] px-4 py-3 font-semibold">
                  Hecho por
                </th>
                <th scope="col" className="w-[24%] px-4 py-3 font-semibold">
                  Acción
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Detalle
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((entry) => {
                const lines = changeLines(entry.changes);
                return (
                  <tr key={entry.id} className="border-t border-border-subtle">
                    <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                      {formatDateTime(entry.created_at)}
                    </td>
                    <td className="px-4 py-3">{entry.admin?.full_name ?? "Cuenta eliminada"}</td>
                    <td className="px-4 py-3 font-semibold">{ACTION_LABEL[entry.action]}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {lines.length > 0 ? lines.map((line) => <div key={line}>{line}</div>) : "—"}
                    </td>
                  </tr>
                );
              })}
              {isLastPage && (
                <tr className="border-t border-border-subtle">
                  <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                    {formatDateTime(createdAt)}
                  </td>
                  <td className="px-4 py-3">Sistema</td>
                  <td className="px-4 py-3 font-semibold">Cuenta creada</td>
                  <td className="px-4 py-3 text-muted-foreground">—</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {total > AUDIT_PAGE_SIZE && (
          <Pagination
            page={page}
            pageSize={AUDIT_PAGE_SIZE}
            total={total}
            loading={audit.isPlaceholderData}
            onPage={setPage}
          />
        )}
      </>
    );
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold">Historial de cambios</h2>
      {content}
    </section>
  );
}
