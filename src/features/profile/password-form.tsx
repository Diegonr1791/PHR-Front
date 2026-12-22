import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";

import { FormField } from "@/components/form-field";
import { SuccessMessage } from "@/components/success-message";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PASSWORD_HINT, isStrongPassword } from "@/features/auth/password-policy";
import { getApiError, getErrorMessage, getFieldErrors } from "@/lib/api-error";
import { cn } from "@/lib/utils";

import { changePassword, type PasswordChangeInput } from "./api";

type Field = "current" | "next" | "repeat";
type FieldErrors = Partial<Record<Field, string>>;

const REPEAT_MISMATCH = "Las contraseñas no coinciden.";

type PasswordFormProps = {
  /** "Contraseña actual" en el perfil, "Contraseña temporal" en el cambio obligatorio. */
  currentLabel: string;
  submitLabel: string;
  /** Se muestra junto al botón después de un cambio exitoso, hasta que se vuelve a editar. */
  successMessage?: string;
  onSuccess: () => void;
  /** En la pantalla de cambio obligatorio el botón ocupa todo el ancho, como en el ingreso. */
  wideSubmit?: boolean;
  className?: string;
};

/** Cambio de contraseña: la actual, la nueva y su repetición. */
export function PasswordForm({
  currentLabel,
  submitLabel,
  successMessage,
  onSuccess,
  wideSubmit = false,
  className,
}: PasswordFormProps) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [repeat, setRepeat] = useState("");
  const [clientErrors, setClientErrors] = useState<FieldErrors>({});

  const mutation = useMutation({
    mutationFn: (input: PasswordChangeInput) => changePassword(input),
    onSuccess: () => {
      setCurrent("");
      setNext("");
      setRepeat("");
      onSuccess();
    },
  });

  const currentLower = currentLabel.toLowerCase();
  const serverErrors = mutation.error ? fieldErrorsFrom(mutation.error, currentLower) : {};
  const errors: FieldErrors = { ...serverErrors, ...clientErrors };
  const generalError =
    mutation.error && Object.keys(serverErrors).length === 0
      ? getErrorMessage(mutation.error)
      : null;

  const edit = (apply: () => void) => {
    apply();
    if (mutation.isSuccess) mutation.reset();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const found: FieldErrors = {};
    if (!current) found.current = `Ingresá tu ${currentLower}.`;
    if (!isStrongPassword(next)) found.next = PASSWORD_HINT;
    else if (repeat !== next) found.repeat = REPEAT_MISMATCH;
    setClientErrors(found);
    if (Object.keys(found).length > 0) return;

    mutation.reset();
    mutation.mutate({ current_password: current, new_password: next });
  };

  return (
    <form onSubmit={submit} noValidate className={cn("flex flex-col gap-[18px]", className)}>
      {generalError && <Alert>{generalError}</Alert>}
      <FormField label={currentLabel} error={errors.current}>
        <Input
          type="password"
          autoComplete="current-password"
          value={current}
          onChange={(event) => edit(() => setCurrent(event.target.value))}
        />
      </FormField>
      <FormField label="Contraseña nueva" hint={PASSWORD_HINT} error={errors.next}>
        <Input
          type="password"
          autoComplete="new-password"
          value={next}
          onChange={(event) => edit(() => setNext(event.target.value))}
        />
      </FormField>
      <FormField label="Repetir contraseña nueva" error={errors.repeat}>
        <Input
          type="password"
          autoComplete="new-password"
          value={repeat}
          onChange={(event) => edit(() => setRepeat(event.target.value))}
        />
      </FormField>
      <div className={cn("flex items-center gap-4", wideSubmit && "flex-col items-stretch")}>
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? "Guardando…" : submitLabel}
        </Button>
        {successMessage && mutation.isSuccess && <SuccessMessage>{successMessage}</SuccessMessage>}
      </div>
    </form>
  );
}

/** Errores de la API convertidos en errores de cada campo. */
function fieldErrorsFrom(error: unknown, currentLower: string): FieldErrors {
  const { code } = getApiError(error);
  if (code === "wrong_password") return { current: `La ${currentLower} no es correcta.` };
  if (code === "weak_password") return { next: PASSWORD_HINT };
  if (code === "validation_error") {
    const result: FieldErrors = {};
    for (const { field } of getFieldErrors(error)) {
      if (field === "current_password") result.current = `Ingresá tu ${currentLower}.`;
      if (field === "new_password") result.next = PASSWORD_HINT;
    }
    return result;
  }
  return {};
}
