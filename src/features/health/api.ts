import { api } from "@/lib/api";

export type Liveness = { status: "ok" };
export type Readiness = { status: "ok" | "unavailable"; database: "ok" | "unavailable" };

export async function getLiveness(): Promise<Liveness> {
  const { data } = await api.get<Liveness>("/health");
  return data;
}

export async function getReadiness(): Promise<Readiness> {
  // Acá 503 es una respuesta válida (base caída), así que no se trata como error.
  const { data } = await api.get<Readiness>("/health/ready", {
    validateStatus: (status) => status === 200 || status === 503,
  });
  return data;
}
