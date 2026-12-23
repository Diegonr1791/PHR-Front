import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";

import {
  archiveVisit,
  createVisit,
  getMedication,
  getVisit,
  listDeletedVisits,
  restoreVisit,
  updateVisit,
} from "./api";
import type { VisitInput } from "./types";

const OVERVIEW_KEY = ["medication", "overview"] as const;
const DELETED_KEY = ["medication", "deleted"] as const;
const visitKey = (id: string) => ["medication", "visit", id] as const;

export function useMedication() {
  // Siempre fresca al entrar: es la lista de la que parte una visita nueva.
  return useQuery({ queryKey: OVERVIEW_KEY, queryFn: getMedication, staleTime: 0 });
}

export function useVisit(id: string) {
  return useQuery({ queryKey: visitKey(id), queryFn: () => getVisit(id), staleTime: 0 });
}

export function useDeletedVisits(page: number, pageSize: number) {
  return useQuery({
    queryKey: [...DELETED_KEY, page, pageSize],
    queryFn: () => listDeletedVisits(page, pageSize),
    placeholderData: keepPreviousData,
  });
}

function refreshMedication(queryClient: QueryClient) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: OVERVIEW_KEY }),
    queryClient.invalidateQueries({ queryKey: DELETED_KEY }),
  ]);
}

/** Carga una visita, o corrige `saved` si ya existe. */
export function useSaveVisit(saved?: { id: string; revision: number }) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (visit: VisitInput) =>
      saved ? updateVisit(saved.id, { ...visit, revision: saved.revision }) : createVisit(visit),
    onSuccess: (visit) => {
      queryClient.setQueryData(visitKey(visit.id), visit);
      return refreshMedication(queryClient);
    },
  });
}

/** Eliminar es una baja lógica, y se puede recuperar. */
export function useArchiveVisit() {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: archiveVisit, onSuccess: () => refreshMedication(queryClient) });
}

export function useRestoreVisit() {
  const queryClient = useQueryClient();
  return useMutation({ mutationFn: restoreVisit, onSuccess: () => refreshMedication(queryClient) });
}
