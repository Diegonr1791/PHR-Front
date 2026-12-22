import { api } from "@/lib/api";
import { getApiError } from "@/lib/api-error";

import type { AuthConfig, GoogleLoginInput, LoginInput, RegisterInput, UserMe } from "./types";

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

export async function getAuthConfig(): Promise<AuthConfig> {
  const { data } = await api.get<AuthConfig>("/v1/auth/config");
  return data;
}

export async function login(input: LoginInput): Promise<UserMe> {
  const { data } = await api.post<UserMe>("/v1/auth/login", input);
  return data;
}

export async function register(input: RegisterInput): Promise<UserMe> {
  const { data } = await api.post<UserMe>("/v1/auth/register", input);
  return data;
}

export async function googleLogin(input: GoogleLoginInput): Promise<UserMe> {
  const { data } = await api.post<UserMe>("/v1/auth/google", input);
  return data;
}

export async function acceptConsent(termsVersion: string): Promise<UserMe> {
  const { data } = await api.post<UserMe>("/v1/users/me/consent", {
    terms_version: termsVersion,
  });
  return data;
}

export async function logout(): Promise<void> {
  await api.post("/v1/auth/logout");
}
