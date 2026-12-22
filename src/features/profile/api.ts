import { api } from "@/lib/api";
import type { UserMe } from "@/features/auth/types";

/** Lo que el usuario puede editar de su cuenta. `avatar_url: null` quita la foto. */
export type ProfileUpdateInput = { full_name: string; avatar_url: string | null };

export type PasswordChangeInput = { current_password: string; new_password: string };

export async function updateProfile(input: ProfileUpdateInput): Promise<UserMe> {
  const { data } = await api.patch<UserMe>("/v1/users/me", input);
  return data;
}

/** La API corta las demás sesiones y le pone a esta una cookie nueva. */
export async function changePassword(input: PasswordChangeInput): Promise<void> {
  await api.post("/v1/users/me/password", input);
}
