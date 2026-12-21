import { RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

import { useLiveness, useReadiness } from "./use-health";

type Tone = "ok" | "error" | "pending";

function StatusRow({ label, tone, text }: { label: string; tone: Tone; text: string }) {
  return (
    <div className="flex items-center justify-between border-b border-border py-3 last:border-b-0">
      <span className="text-[15px]">{label}</span>
      <span
        className={cn(
          "inline-flex items-center gap-2 text-[15px] font-semibold",
          tone === "ok" && "text-primary",
          tone === "error" && "text-destructive",
          tone === "pending" && "text-muted-foreground",
        )}
      >
        <span
          aria-hidden
          className={cn(
            "size-2 rounded-full",
            tone === "ok" && "bg-primary",
            tone === "error" && "bg-destructive",
            tone === "pending" && "bg-muted-foreground",
          )}
        />
        {text}
      </span>
    </div>
  );
}

export function HealthPage() {
  const live = useLiveness();
  const ready = useReadiness();

  const apiTone: Tone = live.isPending ? "pending" : live.isSuccess ? "ok" : "error";
  const apiText = live.isPending ? "Consultando…" : live.isSuccess ? "En línea" : "Sin respuesta";

  const dbOk = ready.data?.database === "ok";
  const dbTone: Tone = ready.isPending ? "pending" : dbOk ? "ok" : "error";
  const dbText = ready.isPending ? "Consultando…" : dbOk ? "Conectada" : "No disponible";

  const refetchAll = () => {
    void live.refetch();
    void ready.refetch();
  };

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center px-6">
      <p className="mb-2 text-sm font-semibold tracking-wide text-muted-foreground uppercase">
        Historia Clínica Personal
      </p>
      <h1 className="mb-8 text-4xl font-semibold">Estado del sistema</h1>

      <Card>
        <CardHeader>
          <CardTitle>Conexión con el servidor</CardTitle>
          <CardDescription>
            Esta pantalla temporal confirma que el frontend llega a la API. Se reemplaza por el
            login en la Fase 7.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <StatusRow label="API" tone={apiTone} text={apiText} />
          <StatusRow label="Base de datos" tone={dbTone} text={dbText} />
          <div className="mt-6">
            <Button
              variant="outline"
              onClick={refetchAll}
              disabled={live.isFetching || ready.isFetching}
            >
              <RefreshCw className={cn((live.isFetching || ready.isFetching) && "animate-spin")} />
              Volver a consultar
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
