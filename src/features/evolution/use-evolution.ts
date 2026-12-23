import { keepPreviousData, useQuery } from "@tanstack/react-query";

import type { Section } from "@/features/studies/types";
import { EVOLUTION_KEY } from "@/features/studies/use-studies";

import { getEvolution } from "./api";

export function useEvolution(section: Section, from: string | null) {
  return useQuery({
    queryKey: [...EVOLUTION_KEY, section, from],
    queryFn: () => getEvolution(section, from),
    // Al cambiar de sección se deja lo anterior hasta que llega lo nuevo, sin parpadeo.
    placeholderData: keepPreviousData,
  });
}
