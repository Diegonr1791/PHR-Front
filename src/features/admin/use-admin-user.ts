import { SESSION_QUERY_KEY } from "@/lib/query-client";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  deactivateUser,
  getUser,
  getUserAudit,
  reactivateUser,
  setTemporaryPassword,
  updateUser,
} from "./api";
import type { AdminUserDetail, AdminUserUpdateInput } from "./types";
import { ADMIN_USERS_KEY } from "./use-admin-users";

const detailKey = (id: string) => [...ADMIN_USERS_KEY, "detail", id] as const;
const auditKey = (id: string) => [...ADMIN_USERS_KEY, "audit", id] as const;

export function useAdminUser(id: string) {
  return useQuery({ queryKey: detailKey(id), queryFn: () => getUser(id) });
}

export function useUserAudit(id: string, page: number) {
  return useQuery({
    queryKey: [...auditKey(id), page],
    queryFn: () => getUserAudit(id, page),
    placeholderData: keepPreviousData,
  });
}

/** Después de una acción: el detalle nuevo va al cache y el historial y el listado se refrescan. */
function useAfterAction(id: string) {
  const queryClient = useQueryClient();
  return (updated?: AdminUserDetail) => {
    if (updated) queryClient.setQueryData(detailKey(id), updated);
    void queryClient.invalidateQueries({ queryKey: auditKey(id) });
    void queryClient.invalidateQueries({ queryKey: [...ADMIN_USERS_KEY, "list"] });
  };
}

export function useUpdateUser(id: string) {
  const queryClient = useQueryClient();
  const afterAction = useAfterAction(id);
  return useMutation({
    mutationFn: (input: AdminUserUpdateInput) => updateUser(id, input),
    onSuccess: (updated) => {
      afterAction(updated);
      // Si el admin se editó a sí mismo, el sidebar tiene que mostrar el nombre nuevo.
      void queryClient.invalidateQueries({ queryKey: SESSION_QUERY_KEY });
    },
  });
}

export function useSetActive(id: string) {
  const afterAction = useAfterAction(id);
  return useMutation({
    mutationFn: (active: boolean) => (active ? reactivateUser(id) : deactivateUser(id)),
    onSuccess: afterAction,
  });
}

/** La contraseña queda solo en el resultado de la mutación, hasta que el admin la cierra. */
export function useTemporaryPassword(id: string) {
  const queryClient = useQueryClient();
  const afterAction = useAfterAction(id);
  return useMutation({
    mutationFn: () => setTemporaryPassword(id),
    onSuccess: () => {
      queryClient.setQueryData<AdminUserDetail>(
        detailKey(id),
        (user) => user && { ...user, must_change_password: true },
      );
      afterAction();
    },
  });
}
