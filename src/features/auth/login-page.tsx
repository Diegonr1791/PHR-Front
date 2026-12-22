import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { Link } from "react-router";

import { AuthShell } from "@/components/auth-shell";
import { FormField } from "@/components/form-field";
import { ErrorState, LoadingState } from "@/components/page-status";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getApiError, getErrorMessage } from "@/lib/api-error";

import { login } from "./api";
import { OrDivider } from "./divider";
import { GoogleSignIn } from "./google/google-sign-in";
import type { LoginInput } from "./types";
import { useCompleteLogin } from "./use-complete-login";
import { useAuthConfig } from "./use-session";

const HIGHLIGHTS = [
  "Línea de tiempo de toda tu historia",
  "Archivos privados, solo para vos",
  "Exportación completa cuando la necesites",
];

export function LoginPage() {
  const config = useAuthConfig();

  return (
    <AuthShell>
      <div className="flex w-full max-w-[976px] items-center justify-center gap-24">
        <section className="flex max-w-[460px] flex-1 flex-col gap-5">
          <h1 className="text-[40px] leading-tight font-semibold">
            Tus estudios médicos, en orden y en un solo lugar.
          </h1>
          <p className="text-[17px] text-muted-foreground">
            Subí una foto o un PDF, revisá los datos que propone la lectura automática y encontrá
            cualquier estudio por fecha, categoría o palabra.
          </p>
          <ul className="flex flex-col gap-2.5">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-baseline gap-2.5">
                <span
                  aria-hidden
                  className="size-1.5 shrink-0 -translate-y-0.5 rounded-full bg-primary"
                />
                {item}
              </li>
            ))}
          </ul>
        </section>

        <section className="w-[420px] shrink-0 rounded-lg border border-border bg-card p-10">
          {config.isPending ? (
            <LoadingState />
          ) : config.isError ? (
            <ErrorState
              message={getErrorMessage(config.error)}
              onRetry={() => void config.refetch()}
            />
          ) : (
            <div className="flex flex-col gap-[18px]">
              <div className="flex flex-col gap-1">
                <h2 className="text-[26px] leading-tight font-semibold">Ingresar</h2>
                <p className="text-sm text-muted-foreground">
                  {config.data.google_client_id
                    ? "Con tu email o con tu cuenta de Google."
                    : "Con tu email y tu contraseña."}
                </p>
              </div>
              {config.data.google_client_id && (
                <>
                  <GoogleSignIn config={config.data} width={340} />
                  <OrDivider />
                </>
              )}
              <EmailLoginForm />
              <p className="text-center text-sm text-muted-foreground">
                ¿No tenés cuenta?{" "}
                <Link
                  to="/registro"
                  className="font-semibold text-primary underline-offset-4 hover:underline"
                >
                  Crear una cuenta
                </Link>
              </p>
            </div>
          )}
        </section>
      </div>
    </AuthShell>
  );
}

function EmailLoginForm() {
  const completeLogin = useCompleteLogin();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const mutation = useMutation({
    mutationFn: (input: LoginInput) => login(input),
    onSuccess: completeLogin,
  });

  const code = mutation.error ? getApiError(mutation.error).code : null;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    mutation.mutate({ email, password });
  };

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-[18px]">
      {code && (
        <Alert variant={code === "use_google_login" ? "warning" : "destructive"}>
          {getErrorMessage(mutation.error)}
        </Alert>
      )}
      <FormField label="Email">
        <Input
          type="email"
          autoComplete="email"
          placeholder="nombre@ejemplo.com"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </FormField>
      <FormField label="Contraseña">
        <Input
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </FormField>
      <Button type="submit" disabled={mutation.isPending || !email || !password}>
        {mutation.isPending ? "Ingresando…" : "Ingresar"}
      </Button>
    </form>
  );
}
