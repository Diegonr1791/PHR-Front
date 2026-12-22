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

/** `GET /v1/auth/config`: lo que la web necesita saber antes del login. */
export type AuthConfig = {
  registration_enabled: boolean;
  google_client_id: string | null;
  terms_version: string;
};

export type LoginInput = { email: string; password: string };

export type RegisterInput = {
  full_name: string;
  email: string;
  password: string;
  accept_terms: boolean;
  terms_version: string;
};

export type GoogleLoginInput = {
  id_token: string;
  accept_terms?: boolean;
  terms_version?: string;
};
