import { useEffect, useId, useRef, type ReactNode } from "react";

import { Button } from "@/components/ui/button";

type ConfirmDialogProps = {
  title: string;
  children: ReactNode;
  /** La opción segura: es la destacada y también lo que hace Escape. */
  cancelLabel: string;
  confirmLabel: string;
  confirmDisabled?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

/** Pregunta antes de seguir. El `<dialog>` nativo ya maneja el foco y Escape. */
export function ConfirmDialog({
  title,
  children,
  cancelLabel,
  confirmLabel,
  confirmDisabled,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => dialog.current?.showModal(), []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
      className="m-auto w-[440px] rounded-lg border border-border bg-card p-8 text-foreground backdrop:bg-foreground/40"
    >
      <h2 id={titleId} className="text-xl font-semibold">
        {title}
      </h2>
      <div className="mt-1.5 text-muted-foreground">{children}</div>
      <div className="mt-6 flex gap-3">
        <Button onClick={onCancel}>{cancelLabel}</Button>
        <Button variant="outline" disabled={confirmDisabled} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  );
}
