import { api } from "@/lib/api";

export type Liveness = { status: "ok" };
export type Readiness = { status: "ok" | "unavailable"; database: "ok" | "unavailable" };

export async function getLiveness(): Promise<Liveness> {
  const { data } = await api.get<Liveness>("/health");
  return data;
}

export async function getReadiness(): Promise<Readiness> {
  // 503 is a valid answer here (database down), so don't treat it as an error.
  const { data } = await api.get<Readiness>("/health/ready", {
    validateStatus: (status) => status === 200 || status === 503,
  });
  return data;
}
