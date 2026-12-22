import type { Location } from "react-router";

import type { UserMe } from "./types";
import { useSetSession } from "./use-session";

/** A dónde volver después del login: la pantalla que se quería abrir, o el inicio. */
export function redirectTarget(location: Location): string {
  const state: unknown = location.state;
  return state && typeof state === "object" && "from" in state && typeof state.from === "string"
    ? state.from
    : "/";
}

/**
 * Guarda la sesión que devolvió el login o el registro. La redirección la hace `RequireGuest`
 * al ver la sesión, hacia `redirectTarget`.
 */
export function useCompleteLogin() {
  const setSession = useSetSession();
  return (user: UserMe) => {
    setSession(user);
  };
}
