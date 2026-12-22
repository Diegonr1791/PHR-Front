import axios from "axios";

/**
 * Traducción de los errores de la API a mensajes para el usuario. Es el único lugar donde
 * se convierte un código (`invalid_credentials`, `email_taken`...) en texto: nunca se
 * muestra un código ni un mensaje técnico.
 */

const FALLBACK = "Algo salió mal. Probá de nuevo en unos minutos.";

const MESSAGES: Record<string, string> = {
  // Sesión y permisos
  not_authenticated: "Tu sesión terminó. Volvé a ingresar.",
  forbidden: "No tenés permisos para hacer esto.",
  csrf_failed: "Se venció la sesión de seguridad. Recargá la página y probá de nuevo.",
  consent_required: "Necesitamos tu consentimiento para continuar.",
  password_change_required: "Tenés que cambiar tu contraseña para continuar.",
  // Ingreso y registro
  invalid_credentials: "Email o contraseña incorrectos.",
  use_google_login: "Esta cuenta usa Google para ingresar. Tocá Continuar con Google.",
  account_disabled:
    "Tu cuenta está desactivada. Si creés que es un error, hablá con el administrador.",
  too_many_attempts: "Hiciste muchos intentos seguidos. Esperá un minuto y volvé a probar.",
  invalid_google_token: "No pudimos validar tu cuenta de Google. Probá de nuevo.",
  registration_closed: "Por ahora la app no acepta cuentas nuevas.",
  email_taken: "Ese email ya tiene una cuenta.",
  weak_password: "Tiene que tener al menos 10 caracteres, una letra y un número.",
  // Mi cuenta
  no_local_password: "Tu cuenta no tiene contraseña: ingresás con Google.",
  wrong_password: "La contraseña actual no es correcta.",
  // Administración
  user_not_found: "No encontramos ese usuario. Puede que la lista esté desactualizada.",
  cannot_deactivate_self: "No podés desactivar tu propia cuenta.",
  cannot_change_own_role: "No podés cambiar tu propio rol.",
  cannot_reset_own_password: "Para cambiar tu contraseña usá Mi perfil.",
  last_admin: "Tiene que quedar al menos un administrador activo.",
  google_only_account: "Esta cuenta entra solo con Google: no tiene contraseña.",
  // Generales
  validation_error: "Revisá los datos ingresados.",
  not_found: "No encontramos lo que buscabas.",
  network_error: "No pudimos conectarnos con el servidor. Revisá tu conexión y probá de nuevo.",
};

export type ApiErrorInfo = { code: string; status: number | undefined };

/** Código del error: el `code` del contrato, o uno propio si no hubo respuesta de la API. */
export function getApiError(error: unknown): ApiErrorInfo {
  if (!axios.isAxiosError(error)) return { code: "unknown_error", status: undefined };
  const response = error.response;
  if (!response) return { code: "network_error", status: undefined };

  const data: unknown = response.data;
  if (data && typeof data === "object" && "code" in data && typeof data.code === "string") {
    return { code: data.code, status: response.status };
  }
  return {
    code: response.status >= 500 ? "server_error" : "unknown_error",
    status: response.status,
  };
}

export function errorMessage(code: string): string {
  return MESSAGES[code] ?? FALLBACK;
}

export function getErrorMessage(error: unknown): string {
  return errorMessage(getApiError(error).code);
}

/** Campos con error de un 422 `validation_error` (`errors: [{field, type}]`). */
export function getFieldErrors(error: unknown): { field: string; type: string }[] {
  if (!axios.isAxiosError(error)) return [];
  const data: unknown = error.response?.data;
  if (!data || typeof data !== "object" || !("errors" in data) || !Array.isArray(data.errors)) {
    return [];
  }
  return data.errors.flatMap((item: unknown) =>
    item &&
    typeof item === "object" &&
    "field" in item &&
    typeof item.field === "string" &&
    "type" in item &&
    typeof item.type === "string"
      ? [{ field: item.field, type: item.type }]
      : [],
  );
}
