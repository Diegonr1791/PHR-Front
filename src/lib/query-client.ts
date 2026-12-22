import { QueryCache, QueryClient } from "@tanstack/react-query";

import { getApiError } from "@/lib/api-error";

/** Clave de la sesión (`GET /v1/users/me`): `null` es "no hay sesión". */
export const SESSION_QUERY_KEY = ["session"] as const;

function isClientError(error: unknown): boolean {
  const { status } = getApiError(error);
  return status !== undefined && status >= 400 && status < 500;
}

export const queryClient: QueryClient = new QueryClient({
  queryCache: new QueryCache({
    // Si cualquier consulta responde 401, la sesión terminó: el guard manda al login.
    onError: (error) => {
      if (getApiError(error).status === 401) queryClient.setQueryData(SESSION_QUERY_KEY, null);
    },
  }),
  defaultOptions: {
    queries: {
      // Un 4xx no se arregla reintentando; un error de red o un 5xx sí, una vez.
      retry: (failureCount, error) => failureCount < 1 && !isClientError(error),
      refetchOnWindowFocus: false,
      staleTime: 30_000,
    },
    mutations: { retry: false },
  },
});
