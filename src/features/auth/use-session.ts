import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router";

import { SESSION_QUERY_KEY } from "@/lib/query-client";

import { getCurrentUser, logout } from "./api";

export function useSession() {
  return useQuery({ queryKey: SESSION_QUERY_KEY, queryFn: getCurrentUser, staleTime: 5 * 60_000 });
}

/** Cierra la sesión y vuelve al login. Aunque el servidor falle, la sesión local se limpia. */
export function useLogout() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: logout,
    onSettled: () => {
      queryClient.removeQueries({
        predicate: (query) => query.queryKey[0] !== SESSION_QUERY_KEY[0],
      });
      queryClient.setQueryData(SESSION_QUERY_KEY, null);
      void navigate("/ingresar", { replace: true });
    },
  });
}
