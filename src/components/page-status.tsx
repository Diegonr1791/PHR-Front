import { RefreshCw } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { useDelayedFlag } from "@/lib/use-delayed-flag";
import { cn } from "@/lib/utils";

/** Tiempo de espera a partir del cual se asume que Render está despertando. */
export const WAKING_DELAY_MS = 3_000;

export function Spinner({ className = "size-8" }: { className?: string }) {
  return (
    <svg
      className={cn("animate-spin motion-reduce:animate-none", className)}
      viewBox="0 0 32 32"
      aria-hidden
    >
      <circle cx="16" cy="16" r="13" fill="none" className="stroke-border-subtle" strokeWidth="3" />
      <path
        d="M16 3a13 13 0 0 1 13 13"
        fill="none"
        className="stroke-primary"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Centered({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-[60vh] flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
      {children}
    </div>
  );
}

/**
 * Carga de una pantalla. Si tarda más de unos segundos, avisa que el servidor está
 * despertando (el plan gratuito de Render tarda hasta un minuto la primera vez).
 */
export function LoadingState({ label = "Cargando…" }: { label?: string }) {
  const waking = useDelayedFlag(true, WAKING_DELAY_MS);

  return (
    <Centered>
      <div role="status" aria-live="polite" className="flex flex-col items-center gap-3.5">
        <Spinner />
        {waking ? (
          <>
            <p className="font-serif text-xl font-semibold">Iniciando el servidor</p>
            <p className="max-w-xs text-sm text-muted-foreground">
              Puede tardar hasta un minuto la primera vez. No cierres la página.
            </p>
          </>
        ) : (
          <p className="text-muted-foreground">{label}</p>
        )}
      </div>
    </Centered>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Centered>
      <div role="alert" className="flex max-w-md flex-col items-center gap-3">
        <p className="font-serif text-xl font-semibold">No pudimos cargar esta pantalla</p>
        <p className="text-muted-foreground">{message}</p>
      </div>
      {onRetry && (
        <Button variant="outline" onClick={onRetry}>
          <RefreshCw />
          Reintentar
        </Button>
      )}
    </Centered>
  );
}
