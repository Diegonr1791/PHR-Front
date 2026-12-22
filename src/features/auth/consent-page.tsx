import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Navigate, useNavigate } from "react-router";

import { AuthShell } from "@/components/auth-shell";
import { ErrorState, LoadingState } from "@/components/page-status";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { getErrorMessage } from "@/lib/api-error";

import { acceptConsent } from "./api";
import { ConsentChecks } from "./consent-checks";
import { CONSENT_MISSING, hasFullConsent, type ConsentState } from "./consent";
import { useAuthConfig, useLogout, useSession, useSetSession } from "./use-session";

/** Consentimiento pendiente: admin creado por comando o términos nuevos (RN-U4). */
export function ConsentPage() {
  const { data: user } = useSession();
  const config = useAuthConfig();
  const setSession = useSetSession();
  const navigate = useNavigate();
  const logout = useLogout();
  const [consent, setConsent] = useState<ConsentState>({ terms: false, health: false });
  const [consentError, setConsentError] = useState<string>();

  const mutation = useMutation({
    mutationFn: (termsVersion: string) => acceptConsent(termsVersion),
    onSuccess: (updated) => {
      setSession(updated);
      void navigate("/", { replace: true });
    },
  });

  if (user && !user.consent_required) return <Navigate to="/" replace />;

  const submit = () => {
    if (!config.data) return;
    if (!hasFullConsent(consent)) {
      setConsentError(CONSENT_MISSING);
      return;
    }
    setConsentError(undefined);
    mutation.mutate(config.data.terms_version);
  };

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
        ) : (
          <div className="flex flex-col gap-4">
            <h1 className="text-[28px] leading-tight font-semibold">Antes de seguir</h1>
            <p className="text-sm text-muted-foreground">
              Necesitamos que aceptes los términos y des tu consentimiento para usar la app.
            </p>
            <ConsentChecks
              value={consent}
              onChange={setConsent}
              termsVersion={config.data.terms_version}
              error={consentError}
            />
            {mutation.isError && <Alert>{getErrorMessage(mutation.error)}</Alert>}
            <div className="flex gap-2">
              <Button onClick={submit} disabled={mutation.isPending}>
                {mutation.isPending ? "Guardando…" : "Aceptar y continuar"}
              </Button>
              <Button variant="outline" onClick={() => logout.mutate()} disabled={logout.isPending}>
                Salir
              </Button>
            </div>
          </div>
        )}
      </section>
    </AuthShell>
  );
}
