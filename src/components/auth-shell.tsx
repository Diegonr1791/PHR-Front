import type { ReactNode } from "react";

/**
 * Marco de las pantallas fuera de la app: encabezado, contenido y aviso legal. `action`
 * reemplaza el texto de la derecha del encabezado (por ejemplo, un botón para salir).
 */
export function AuthShell({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="flex items-center justify-between border-b border-border-subtle px-12 py-7">
        <span className="font-serif text-xl font-semibold">Mi Historia Clínica</span>
        {action ?? <span className="text-[13px] text-muted-foreground">Uso personal</span>}
      </header>
      <main className="flex flex-1 items-center justify-center px-12 py-14">{children}</main>
      <footer className="border-t border-border-subtle px-12 py-5 text-[13px] text-muted-foreground">
        Esta plataforma y sus resúmenes automáticos son de uso organizativo personal y no reemplazan
        el diagnóstico médico profesional.
      </footer>
    </div>
  );
}
