import type { Section } from "@/features/studies/types";
import { api } from "@/lib/api";

import type { Evolution } from "./types";

/** `from` es una fecha sola ("2025-12-23"), o `null` para traer todo. */
export async function getEvolution(section: Section, from: string | null): Promise<Evolution> {
  const { data } = await api.get<Evolution>("/v1/evolution", {
    params: { section, from: from ?? undefined },
  });
  return data;
}
