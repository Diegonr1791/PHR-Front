import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Link } from "react-router";

import { AuthShell } from "@/components/auth-shell";
import { FormField } from "@/components/form-field";
import { ErrorState, LoadingState } from "@/components/page-status";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getApiError, getErrorMessage, getFieldErrors } from "@/lib/api-error";

import { register } from "./api";
import { ConsentChecks } from "./consent-checks";
import { CONSENT_MISSING, hasFullConsent, type ConsentState } from "./consent";
import { OrDivider } from "./divider";
import { GoogleSignIn } from "./google/google-sign-in";
import type { AuthConfig, RegisterInput } from "./types";
import { useCompleteLogin } from "./use-complete-login";
import { useAuthConfig } from "./use-session";

const PASSWORD_HINT = "Mínimo 10 caracteres, con al menos una letra y un número.";

const linkClass = "font-semibold text-primary underline-offset-4 hover:underline";

export function RegisterPage() {
  const config = useAuthConfig();

  return (
    <AuthShell>
      <section className="w-[520px] rounded-lg border border-border bg-card p-10">
        {config.isPending ? (
          <LoadingState />
        ) : config.isError ? (
          <ErrorState
            message={getErrorMessage(config.error)}
            onRetry={() => void config.refetch()}
          />
        ) : config.data.registration_enabled ? (
          <RegisterForm config={config.data} />
        ) : (
          <RegistrationClosed />
        )}
      </section>
    </AuthShell>
  );
}

function RegistrationClosed() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-[28px] leading-tight font-semibold">El registro está cerrado</h1>
      <p className="text-muted-foreground">
        Por ahora la app no acepta cuentas nuevas. Si ya tenés una, podés ingresar normalmente.
      </p>
      <div>
        <Button asChild>
          <Link to="/ingresar">Ir a ingresar</Link>
        </Button>
      </div>
    </div>
  );
}

type FieldErrors = Partial<Record<"full_name" | "email" | "password" | "consent", string>>;

const FIELD_ERROR_TEXT: Record<string, string> = {
  full_name: "Ingresá tu nombre.",
  email: "Ingresá un email válido.",
  password: PASSWORD_HINT,
};

/** Errores de la API convertidos en errores de cada campo. */
function fieldErrorsFrom(error: unknown): FieldErrors {
  const { code } = getApiError(error);
  if (code === "email_taken") return { email: "Ese email ya tiene una cuenta." };
  if (code === "weak_password") return { password: getErrorMessage(error) };
  if (code === "consent_required") return { consent: CONSENT_MISSING };
  if (code === "validation_error") {
    const result: FieldErrors = {};
    for (const { field } of getFieldErrors(error)) {
      const text = FIELD_ERROR_TEXT[field];
      if (text) result[field as keyof FieldErrors] = text;
    }
    return result;
  }
  return {};
}

function RegisterForm({ config }: { config: AuthConfig }) {
  const completeLogin = useCompleteLogin();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [consent, setConsent] = useState<ConsentState>({ terms: false, health: false });
  const [clientErrors, setClientErrors] = useState<FieldErrors>({});
  const mutation = useMutation({
    mutationFn: (input: RegisterInput) => register(input),
    onSuccess: completeLogin,
  });

  const serverErrors = mutation.error ? fieldErrorsFrom(mutation.error) : {};
  const errors: FieldErrors = { ...serverErrors, ...clientErrors };
  const generalError =
    mutation.error && Object.keys(serverErrors).length === 0
      ? getErrorMessage(mutation.error)
      : null;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const missing: FieldErrors = {};
    if (!fullName.trim()) missing.full_name = FIELD_ERROR_TEXT.full_name;
    if (!email.trim()) missing.email = FIELD_ERROR_TEXT.email;
    if (!password) missing.password = PASSWORD_HINT;
    if (!hasFullConsent(consent)) missing.consent = CONSENT_MISSING;
    setClientErrors(missing);
    if (Object.keys(missing).length > 0) return;

    mutation.mutate({
      full_name: fullName,
      email,
      password,
      accept_terms: true,
      terms_version: config.terms_version,
    });
  };

  return (
    <div className="flex flex-col gap-[18px]">
      <div className="flex flex-col gap-1">
        <h1 className="text-[28px] leading-tight font-semibold">Crear una cuenta</h1>
        <p className="text-sm text-muted-foreground">
          Tu historia clínica es privada: nadie más ve tus estudios.
        </p>
      </div>
      {config.google_client_id && (
        <>
          <GoogleSignIn config={config} width={400} />
          <OrDivider />
        </>
      )}
      <form onSubmit={submit} noValidate className="flex flex-col gap-[18px]">
        {generalError && <Alert>{generalError}</Alert>}
        <FormField label="Nombre completo" error={errors.full_name}>
          <Input
            autoComplete="name"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
          />
        </FormField>
        <FormField
          label="Email"
          error={
            errors.email &&
            (getApiError(mutation.error).code === "email_taken" && !clientErrors.email ? (
              <>
                {errors.email}{" "}
                <Link
                  to="/ingresar"
                  className="font-semibold text-destructive underline underline-offset-4"
                >
                  Ingresar
                </Link>
              </>
            ) : (
              errors.email
            ))
          }
        >
          <Input
            type="email"
            autoComplete="email"
            placeholder="nombre@ejemplo.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </FormField>
        <FormField label="Contraseña" hint={PASSWORD_HINT} error={errors.password}>
          <Input
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </FormField>
        <ConsentChecks
          value={consent}
          onChange={setConsent}
          termsVersion={config.terms_version}
          error={errors.consent}
        />
        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? "Creando tu cuenta…" : "Crear cuenta"}
        </Button>
        <p className="text-center text-sm text-muted-foreground">
          ¿Ya tenés cuenta?{" "}
          <Link to="/ingresar" className={linkClass}>
            Ingresar
          </Link>
        </p>
      </form>
    </div>
  );
}
