import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { deactivateUser, listUsers, reactivateUser } from "./api";
import type { AdminUserDetail, AdminUserRow, Page, UserFilters } from "./types";

export const ADMIN_USERS_KEY = ["admin", "users"] as const;

/** Lista paginada. Mientras carga otra página o filtro, sigue mostrando la anterior. */
export function useAdminUsers(filters: UserFilters) {
  return useQuery({
    queryKey: [...ADMIN_USERS_KEY, "list", filters],
    queryFn: () => listUsers(filters),
    placeholderData: keepPreviousData,
  });
}

type SetActiveInput = { id: string; active: boolean };

/** Desactiva o reactiva una cuenta y actualiza las filas que ya están en pantalla. */
export function useSetUserActive() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, active }: SetActiveInput) =>
      active ? reactivateUser(id) : deactivateUser(id),
    onSuccess: (updated: AdminUserDetail) => {
      queryClient.setQueriesData<Page<AdminUserRow>>(
        { queryKey: [...ADMIN_USERS_KEY, "list"] },
        (page) =>
          page && {
            ...page,
            items: page.items.map((row) =>
              row.id === updated.id ? { ...row, is_active: updated.is_active } : row,
            ),
          },
      );
      // Con un filtro de estado, la fila puede dejar de corresponder: se vuelve a pedir.
      void queryClient.invalidateQueries({ queryKey: ADMIN_USERS_KEY });
    },
  });
}
