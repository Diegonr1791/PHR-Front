import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent, type ReactNode } from "react";

import { FormField } from "@/components/form-field";
import { PageHeader } from "@/components/page-header";
import { SuccessMessage } from "@/components/success-message";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UserAvatar } from "@/components/user-avatar";
import type { AuthProvider, UserMe } from "@/features/auth/types";
import { useSession, useSetSession } from "@/features/auth/use-session";
import { getApiError, getErrorMessage, getFieldErrors } from "@/lib/api-error";

import { updateProfile, type ProfileUpdateInput } from "./api";
import { PasswordForm } from "./password-form";

const PROVIDER_LABELS: Record<AuthProvider, string[]> = {
  local: ["Email y contraseña"],
  google: ["Google"],
  both: ["Email y contraseña", "Google"],
};

export function ProfilePage() {
  const { data: user } = useSession();
  // RequireSession ya garantiza la sesión; esto solo conforma a TypeScript.
  if (!user) return null;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        title="Mi perfil"
        description="Tus datos de cuenta. El perfil médico llega en una próxima versión."
      />
      <ProfileSection title="Datos personales" description="Así te ves en la app.">
        <ProfileForm key={user.id} user={user} />
      </ProfileSection>
      {/* Las cuentas que entran solo con Google no tienen contraseña que cambiar. */}
      {user.has_password && (
        <ProfileSection
          title="Contraseña"
          description="Al cambiarla se cierran tus otras sesiones abiertas."
        >
          <PasswordSection user={user} />
        </ProfileSection>
      )}
    </div>
  );
}

function ProfileSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="grid grid-cols-[220px_minmax(0,1fr)] gap-8 rounded-lg border border-border bg-card p-8">
      <div className="flex flex-col gap-1.5">
        <h2 className="text-xl font-semibold">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  );
}

type ProfileErrors = Partial<Record<"full_name" | "avatar_url", string>>;

const NAME_REQUIRED = "Ingresá tu nombre.";
const AVATAR_INVALID = "Usá una dirección que empiece con https://.";
const AVATAR_PATTERN = /^https:\/\/\S+$/;
const AVATAR_MAX_LENGTH = 512;

function profileErrorsFrom(error: unknown): ProfileErrors {
  if (getApiError(error).code !== "validation_error") return {};
  const result: ProfileErrors = {};
  for (const { field } of getFieldErrors(error)) {
    if (field === "full_name") result.full_name = NAME_REQUIRED;
    if (field === "avatar_url") result.avatar_url = AVATAR_INVALID;
  }
  return result;
}

function ProfileForm({ user }: { user: UserMe }) {
  const setSession = useSetSession();
  // Borrador del formulario: arranca con los datos guardados y se edita localmente.
  const [fullName, setFullName] = useState(user.full_name);
  const [avatarUrl, setAvatarUrl] = useState(user.avatar_url ?? "");
  const [clientErrors, setClientErrors] = useState<ProfileErrors>({});

  const mutation = useMutation({
    mutationFn: (input: ProfileUpdateInput) => updateProfile(input),
    onSuccess: (updated) => setSession(updated),
  });

  const serverErrors = mutation.error ? profileErrorsFrom(mutation.error) : {};
  const errors: ProfileErrors = { ...serverErrors, ...clientErrors };
  const generalError =
    mutation.error && Object.keys(serverErrors).length === 0
      ? getErrorMessage(mutation.error)
      : null;

  const edit = (apply: () => void) => {
    apply();
    // El aviso de "guardado" deja de valer apenas se toca algo.
    if (mutation.isSuccess) mutation.reset();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const name = fullName.trim();
    const avatar = avatarUrl.trim();
    const found: ProfileErrors = {};
    if (!name) found.full_name = NAME_REQUIRED;
    if (avatar && (!AVATAR_PATTERN.test(avatar) || avatar.length > AVATAR_MAX_LENGTH)) {
      found.avatar_url = AVATAR_INVALID;
    }
    setClientErrors(found);
    if (Object.keys(found).length > 0) return;

    mutation.mutate({ full_name: name, avatar_url: avatar || null });
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-[18px]">
      {generalError && <Alert>{generalError}</Alert>}
      <div className="flex items-start gap-4">
        <UserAvatar user={user} size="lg" />
        <div className="flex-1">
          <FormField
            label="URL de la foto"
            hint="Opcional. Dejala vacía para mostrar tus iniciales."
            error={errors.avatar_url}
          >
            <Input
              type="url"
              placeholder="https://…"
              value={avatarUrl}
              onChange={(event) => edit(() => setAvatarUrl(event.target.value))}
            />
          </FormField>
        </div>
      </div>
      <FormField label="Nombre completo" error={errors.full_name}>
        <Input
          autoComplete="name"
          value={fullName}
          onChange={(event) => edit(() => setFullName(event.target.value))}
        />
      </FormField>
      <div className="flex flex-col gap-1.5 text-sm">
        <span className="font-semibold">Email</span>
        <span className="flex h-11 items-center rounded-md border border-border-subtle bg-surface px-3 text-base text-muted-foreground">
          {user.email}
        </span>
        <span className="text-[13px] text-muted-foreground">
          Solo un administrador puede cambiar el email.
        </span>
      </div>
      <div className="flex flex-col gap-1.5 text-sm">
        <span className="font-semibold">Formas de ingreso</span>
        <ul className="flex gap-2">
          {PROVIDER_LABELS[user.auth_provider].map((label) => (
            <li
              key={label}
              className="rounded-md border border-primary px-2.5 py-0.5 text-[13px] font-semibold text-primary"
            >
              {label}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex items-center gap-4">
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? "Guardando…" : "Guardar cambios"}
        </Button>
        {mutation.isSuccess && <SuccessMessage>Guardamos tus cambios.</SuccessMessage>}
      </div>
    </form>
  );
}

function PasswordSection({ user }: { user: UserMe }) {
  const setSession = useSetSession();

  return (
    <PasswordForm
      currentLabel="Contraseña actual"
      submitLabel="Cambiar contraseña"
      successMessage="Cambiamos tu contraseña y cerramos tus otras sesiones."
      onSuccess={() => setSession({ ...user, must_change_password: false })}
      className="max-w-[420px]"
    />
  );
}
