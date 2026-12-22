import { useMutation } from "@tanstack/react-query";
import { useState } from "react";

import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { getApiError, getErrorMessage } from "@/lib/api-error";

import { googleLogin } from "../api";
import { ConsentChecks } from "../consent-checks";
import { CONSENT_MISSING, hasFullConsent, type ConsentState } from "../consent";
import type { AuthConfig, GoogleLoginInput } from "../types";
import { useCompleteLogin } from "../use-complete-login";
import { GoogleButton } from "./google-button";

type GoogleSignInProps = {
  config: AuthConfig;
  /** Ancho del botón, igual al de la columna del formulario. */
  width: number;
};

/**
 * Ingreso con Google. Si la cuenta es nueva, el backend responde 428 `consent_required`: se
 * piden los consentimientos acá mismo y se repite el pedido con el mismo token.
 */
export function GoogleSignIn({ config, width }: GoogleSignInProps) {
  const completeLogin = useCompleteLogin();
  const [pendingToken, setPendingToken] = useState<string | null>(null);
  const [consent, setConsent] = useState<ConsentState>({ terms: false, health: false });
  const [consentError, setConsentError] = useState<string>();

  const mutation = useMutation({
    mutationFn: (input: GoogleLoginInput) => googleLogin(input),
    onSuccess: completeLogin,
    onError: (error, input) => {
      if (getApiError(error).code === "consent_required") setPendingToken(input.id_token);
    },
  });

  if (!config.google_client_id) return null;

  const errorCode = mutation.error ? getApiError(mutation.error).code : null;
  const showError = errorCode && errorCode !== "consent_required";

  if (pendingToken) {
    const submit = () => {
      if (!hasFullConsent(consent)) {
        setConsentError(CONSENT_MISSING);
        return;
      }
      setConsentError(undefined);
      mutation.mutate({
        id_token: pendingToken,
        accept_terms: true,
        terms_version: config.terms_version,
      });
    };

    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-muted-foreground">
          Es la primera vez que ingresás con esta cuenta de Google. Para crear tu cuenta, aceptá los
          términos y el tratamiento de tus datos de salud.
        </p>
        <ConsentChecks
          value={consent}
          onChange={setConsent}
          termsVersion={config.terms_version}
          error={consentError}
        />
        {showError && <GoogleError code={errorCode} error={mutation.error} />}
        <div className="flex gap-2">
          <Button onClick={submit} disabled={mutation.isPending}>
            {mutation.isPending ? "Creando tu cuenta…" : "Aceptar y continuar"}
          </Button>
          <Button variant="outline" onClick={() => setPendingToken(null)}>
            Cancelar
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <GoogleButton
        clientId={config.google_client_id}
        width={width}
        disabled={mutation.isPending}
        onCredential={(idToken) => mutation.mutate({ id_token: idToken })}
      />
      {mutation.isPending && (
        <p role="status" className="text-center text-sm text-muted-foreground">
          Ingresando con Google…
        </p>
      )}
      {showError && <GoogleError code={errorCode} error={mutation.error} />}
    </div>
  );
}

function GoogleError({ code, error }: { code: string; error: unknown }) {
  if (code === "registration_closed") {
    return (
      <Alert variant="warning">
        No hay una cuenta con ese email de Google y por ahora la app no acepta cuentas nuevas. Si ya
        tenés una cuenta, ingresá con tu email y contraseña.
      </Alert>
    );
  }
  return <Alert>{getErrorMessage(error)}</Alert>;
}
