import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";

import { SESSION_QUERY_KEY } from "@/lib/query-client";

import { getAuthConfig, getCurrentUser, logout } from "./api";
import type { UserMe } from "./types";

export function useSession() {
  return useQuery({ queryKey: SESSION_QUERY_KEY, queryFn: getCurrentUser, staleTime: 5 * 60_000 });
}

/** La configuración pública casi no cambia: se pide una vez por visita. */
export function useAuthConfig() {
  return useQuery({ queryKey: ["auth", "config"], queryFn: getAuthConfig, staleTime: Infinity });
}

/** Guarda la cuenta que devolvió el login, el registro o el consentimiento. */
export function useSetSession() {
  const queryClient = useQueryClient();
  return (user: UserMe) => queryClient.setQueryData(SESSION_QUERY_KEY, user);
}

/** Cierra la sesión y vuelve al login. Aunque el servidor falle, la sesión local se limpia. */
export function useLogout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: () => logout(),
    onSettled: () => {
      queryClient.removeQueries({
        predicate: (query) => query.queryKey[0] !== SESSION_QUERY_KEY[0],
      });
      queryClient.setQueryData(SESSION_QUERY_KEY, null);
      void navigate("/ingresar", { replace: true });
    },
  });
}
