import { Check } from "lucide-react";
import type { ReactNode } from "react";

/** Confirmación breve de que algo se guardó, con ícono además del color. */
export function SuccessMessage({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="flex items-center gap-1.5 text-sm text-primary">
      <Check className="size-4 shrink-0" aria-hidden />
      {children}
    </p>
  );
}
