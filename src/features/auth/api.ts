import { api } from "@/lib/api";
import { getApiError } from "@/lib/api-error";

import type { UserMe } from "./types";

/** La cuenta logueada, o `null` si no hay sesión. */
export async function getCurrentUser(): Promise<UserMe | null> {
  try {
    const { data } = await api.get<UserMe>("/v1/users/me");
    return data;
  } catch (error) {
    if (getApiError(error).status === 401) return null;
    throw error;
  }
}

export async function logout(): Promise<void> {
  await api.post("/v1/auth/logout");
}
