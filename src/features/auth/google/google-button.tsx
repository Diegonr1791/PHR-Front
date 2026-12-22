import { useEffect, useRef, useState } from "react";

import { loadGoogleIdentity } from "./google-identity";

type GoogleButtonProps = {
  clientId: string;
  /** Ancho en px: el de la columna del formulario (GIS acepta hasta 400). */
  width: number;
  onCredential: (idToken: string) => void;
  disabled?: boolean;
};

/** Botón oficial de Google. Al elegir la cuenta, entrega el ID token por `onCredential`. */
export function GoogleButton({ clientId, width, onCredential, disabled }: GoogleButtonProps) {
  const container = useRef<HTMLDivElement>(null);
  const callback = useRef(onCredential);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    callback.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    let cancelled = false;
    loadGoogleIdentity()
      .then((google) => {
        if (cancelled || !container.current) return;
        google.accounts.id.initialize({
          client_id: clientId,
          callback: (response) => {
            if (response.credential) callback.current(response.credential);
          },
          ux_mode: "popup",
          auto_select: false,
          cancel_on_tap_outside: true,
        });
        google.accounts.id.renderButton(container.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "rectangular",
          logo_alignment: "center",
          width,
          locale: "es-419",
        });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [clientId, width]);

  if (failed) {
    return (
      <p className="text-center text-sm text-muted-foreground">
        No pudimos cargar el ingreso con Google. Podés usar tu email o recargar la página.
      </p>
    );
  }

  return (
    <div
      ref={container}
      aria-disabled={disabled || undefined}
      className="flex min-h-11 justify-center aria-disabled:pointer-events-none aria-disabled:opacity-50"
    />
  );
}
