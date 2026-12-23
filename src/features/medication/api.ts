import { api } from "@/lib/api";

import type { MedicationOverview, VisitDetail, VisitInput, VisitPage } from "./types";

const VISITS = "/v1/medication/visits";

/** La medicación actual y qué cambió en cada visita. */
export async function getMedication(): Promise<MedicationOverview> {
  const { data } = await api.get<MedicationOverview>("/v1/medication");
  return data;
}

export async function listDeletedVisits(page: number, pageSize: number): Promise<VisitPage> {
  const { data } = await api.get<VisitPage>(VISITS, {
    params: { deleted: true, page, page_size: pageSize },
  });
  return data;
}

export async function getVisit(id: string): Promise<VisitDetail> {
  const { data } = await api.get<VisitDetail>(`${VISITS}/${id}`);
  return data;
}

export async function createVisit(visit: VisitInput): Promise<VisitDetail> {
  const { data } = await api.post<VisitDetail>(VISITS, visit);
  return data;
}

/** Corrige una visita completa. La `revision` detecta si otra pestaña guardó antes. */
export async function updateVisit(
  id: string,
  visit: VisitInput & { revision: number },
): Promise<VisitDetail> {
  const { data } = await api.put<VisitDetail>(`${VISITS}/${id}`, visit);
  return data;
}

/** Baja lógica: sale de la medicación y se puede recuperar. */
export async function archiveVisit(id: string): Promise<void> {
  await api.post(`${VISITS}/${id}/archive`);
}

export async function restoreVisit(id: string): Promise<void> {
  await api.post(`${VISITS}/${id}/restore`);
}
