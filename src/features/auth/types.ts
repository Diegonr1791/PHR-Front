export type Role = "user" | "admin";
export type AuthProvider = "local" | "google" | "both";

/** La cuenta logueada, tal como la devuelve `GET /v1/users/me`. */
export type UserMe = {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  role: Role;
  auth_provider: AuthProvider;
  has_password: boolean;
  must_change_password: boolean;
  consent_required: boolean;
};
