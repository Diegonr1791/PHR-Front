import { useEffect, useId, useRef } from "react";

import { Button } from "@/components/ui/button";

/** Aviso antes de perder correcciones. El `<dialog>` nativo ya maneja el foco y Escape. */
export function LeaveDialog({ onStay, onLeave }: { onStay: () => void; onLeave: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => dialog.current?.showModal(), []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onStay();
      }}
      className="m-auto w-[440px] rounded-lg border border-border bg-card p-8 text-foreground backdrop:bg-foreground/40"
    >
      <h2 id={titleId} className="text-xl font-semibold">
        ¿Salir sin guardar?
      </h2>
      <p className="mt-1.5 text-muted-foreground">
        Vas a perder las correcciones que hiciste. El estudio y sus archivos quedan guardados.
      </p>
      <div className="mt-6 flex gap-3">
        <Button onClick={onStay}>Seguir revisando</Button>
        <Button variant="outline" onClick={onLeave}>
          Salir sin guardar
        </Button>
      </div>
    </dialog>
  );
}
