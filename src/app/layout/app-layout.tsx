import { useState } from "react";
import { Outlet } from "react-router";

import { useLogout, useSession } from "@/features/auth/use-session";

import { Sidebar } from "./sidebar";

/** Marco de las pantallas con sesión: sidebar desplegable, contenido y aviso legal. */
export function AppLayout() {
  const { data: user } = useSession();
  const logout = useLogout();
  const [expanded, setExpanded] = useState(true);

  // RequireSession garantiza que hay usuario; esto solo conforma al tipo.
  if (!user) return null;

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar
        user={user}
        expanded={expanded}
        onToggle={() => setExpanded((value) => !value)}
        onLogout={() => logout.mutate()}
        loggingOut={logout.isPending}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <main className="flex flex-1 justify-center p-12">
          <div className="flex w-full max-w-[880px] flex-col gap-8">
            <Outlet />
          </div>
        </main>
        <footer className="border-t border-border-subtle px-12 py-5 text-[13px] text-muted-foreground">
          Esta plataforma y sus resúmenes automáticos son de uso organizativo personal y no
          reemplazan el diagnóstico médico profesional.
        </footer>
      </div>
    </div>
  );
}
