import { Navigate, useNavigate } from "react-router";

import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { useLogout, useSession, useSetSession } from "@/features/auth/use-session";

import { PasswordForm } from "./password-form";

/** Cambio obligatorio: el usuario entró con una contraseña temporal que le dio un admin. */
export function ChangePasswordPage() {
  const { data: user } = useSession();
  const setSession = useSetSession();
  const navigate = useNavigate();
  const logout = useLogout();

  if (user && !user.must_change_password) return <Navigate to="/" replace />;

  const done = () => {
    if (user) setSession({ ...user, must_change_password: false });
    void navigate("/", { replace: true });
  };

  return (
    <AuthShell
      action={
        <Button
          variant="outline"
          size="sm"
          onClick={() => logout.mutate()}
          disabled={logout.isPending}
        >
          {logout.isPending ? "Saliendo…" : "Salir"}
        </Button>
      }
    >
      <section className="w-[460px] rounded-lg border border-border bg-card p-10">
        <div className="flex flex-col gap-[18px]">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-[28px] leading-tight font-semibold">Elegí una contraseña nueva</h1>
            <p className="text-sm text-muted-foreground">
              Un administrador te asignó una contraseña temporal. Para seguir, reemplazala por una
              propia.
            </p>
          </div>
          <PasswordForm
            currentLabel="Contraseña temporal"
            submitLabel="Guardar y continuar"
            onSuccess={done}
            wideSubmit
          />
        </div>
      </section>
    </AuthShell>
  );
}
