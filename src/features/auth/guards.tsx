import { Navigate, Outlet, useLocation } from "react-router";

import { ErrorState, LoadingState } from "@/components/page-status";
import { getErrorMessage } from "@/lib/api-error";

import { ForbiddenPage } from "./forbidden-page";
import { PENDING_ROUTES } from "./routes";
import { redirectTarget } from "./use-complete-login";
import { useSession } from "./use-session";

/*
 * Protección de rutas. Es solo experiencia de usuario: quien decide los permisos es siempre
 * el backend, que responde 401 o 403 aunque alguien saltee estos controles.
 */

/** Exige una sesión. Sin sesión manda al login y recuerda a dónde quería ir. */
export function RequireSession() {
  const session = useSession();
  const location = useLocation();

  if (session.isPending) return <LoadingState />;
  if (session.isError) {
    return (
      <ErrorState message={getErrorMessage(session.error)} onRetry={() => void session.refetch()} />
    );
  }
  if (!session.data) {
    return <Navigate to="/ingresar" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}

/** Pantallas sin sesión (ingreso y registro): con sesión abierta, van directo a la app. */
export function RequireGuest() {
  const session = useSession();
  const location = useLocation();

  if (session.isPending) return <LoadingState />;
  if (session.isError) {
    return (
      <ErrorState message={getErrorMessage(session.error)} onRetry={() => void session.refetch()} />
    );
  }
  if (session.data) return <Navigate to={redirectTarget(location)} replace />;
  return <Outlet />;
}

/** Exige una cuenta sin pendientes: primero el consentimiento y después la contraseña. */
export function RequireReadyAccount() {
  const { data: user } = useSession();

  if (user?.consent_required) return <Navigate to={PENDING_ROUTES.consent} replace />;
  if (user?.must_change_password) return <Navigate to={PENDING_ROUTES.password} replace />;
  return <Outlet />;
}

/** Solo administradores. Los demás ven el aviso de "sin acceso". */
export function RequireAdmin() {
  const { data: user } = useSession();

  if (user?.role !== "admin") return <ForbiddenPage />;
  return <Outlet />;
}
