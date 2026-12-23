import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { getApiError } from "@/lib/api-error";

import {
  archiveStudy,
  createBiomarker,
  getReadingStatus,
  getStudy,
  listBiomarkers,
  listStudies,
  saveReview,
  startReading,
} from "./api";
import type { StudyReview } from "./types";

const STUDIES_KEY = ["studies"] as const;
const LIST_KEY = [...STUDIES_KEY, "list"] as const;
const detailKey = (id: string) => [...STUDIES_KEY, "detail", id] as const;
const BIOMARKERS_KEY = ["biomarkers"] as const;
const statusKey = (id: string) => [...STUDIES_KEY, "status", id] as const;

const STATUS_INTERVAL_MS = 3_000;
const LIST_INTERVAL_MS = 10_000;

/** Mientras haya un estudio leyéndose, la lista se actualiza sola. */
export function useStudies() {
  return useQuery({
    queryKey: LIST_KEY,
    queryFn: listStudies,
    refetchInterval: ({ state }) =>
      state.data?.items.some((study) => study.status === "processing") ? LIST_INTERVAL_MS : false,
  });
}

export function useStudy(id: string) {
  // Siempre fresco al entrar: la lectura avanza en el servidor sin que la app se entere.
  return useQuery({ queryKey: detailKey(id), queryFn: () => getStudy(id), staleTime: 0 });
}

/** Vuelve a pedir la lista y, si se indica, un estudio. */
export function useRefreshStudies() {
  const queryClient = useQueryClient();
  return (id?: string | null) =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: LIST_KEY }),
      id ? queryClient.invalidateQueries({ queryKey: detailKey(id) }) : undefined,
    ]);
}

/** Consulta el avance cada pocos segundos y, cuando termina, trae el estudio ya leído. */
export function useReadingProgress(id: string) {
  const queryClient = useQueryClient();
  const reading = useQuery({
    queryKey: statusKey(id),
    queryFn: () => getReadingStatus(id),
    refetchInterval: STATUS_INTERVAL_MS,
    // Cada lectura empieza de cero: el resultado de la anterior no sirve.
    staleTime: 0,
    gcTime: 0,
  });
  const finished = reading.data !== undefined && reading.data.status !== "processing";

  useEffect(() => {
    if (!finished) return;
    void queryClient.invalidateQueries({ queryKey: LIST_KEY });
    void queryClient.invalidateQueries({ queryKey: detailKey(id) });
    // Con cada consulta, por si traer el estudio falló la vez anterior.
  }, [finished, reading.dataUpdatedAt, id, queryClient]);

  return reading;
}

/** Pide la lectura. Si otra pestaña ya la pidió no es un error: se muestra cómo está. */
export async function requestReading(id: string): Promise<void> {
  try {
    await startReading(id);
  } catch (error) {
    if (getApiError(error).code !== "invalid_record_status") throw error;
  }
}

export function useRetryReading(id: string) {
  const refresh = useRefreshStudies();
  return useMutation({ mutationFn: () => requestReading(id), onSuccess: () => refresh(id) });
}

export function useDiscardStudy() {
  const refresh = useRefreshStudies();
  return useMutation({ mutationFn: archiveStudy, onSuccess: () => refresh() });
}

export function useSaveReview(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (review: StudyReview) => saveReview(id, review),
    onSuccess: (study) => {
      queryClient.setQueryData(detailKey(id), study);
      return queryClient.invalidateQueries({ queryKey: LIST_KEY });
    },
  });
}

export function useBiomarkers() {
  return useQuery({ queryKey: BIOMARKERS_KEY, queryFn: listBiomarkers });
}

export function useCreateBiomarker() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createBiomarker,
    // Se espera la lista nueva, para que el análisis ya se pueda elegir.
    onSuccess: () => queryClient.invalidateQueries({ queryKey: BIOMARKERS_KEY }),
  });
}
