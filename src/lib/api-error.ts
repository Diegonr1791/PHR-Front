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
  // Estudios
  record_not_found: "No encontramos ese estudio.",
  file_not_found: "No encontramos ese archivo. Recargá la página.",
  unsupported_file_type: "Este archivo no es un PDF, JPG, PNG o WEBP. Quitalo para continuar.",
  file_too_large: "Pesa más de 20 MB. Quitalo para continuar.",
  unreadable_file: "Está dañado o tiene contraseña. Quitalo para continuar.",
  too_many_files: "Un estudio puede tener hasta 10 archivos.",
  no_files: "Agregá al menos un archivo.",
  invalid_record_status: "El estudio cambió mientras tanto. Recargá la página.",
  storage_unavailable: "No pudimos acceder a los archivos. Probá de nuevo en unos minutos.",
  record_changed: "Este estudio se modificó en otra pestaña o dispositivo.",
  study_date_required: "Falta la fecha del estudio.",
  study_date_in_future: "La fecha del estudio no puede ser posterior a hoy.",
  duplicate_biomarker: "Hay un análisis repetido. Dejá uno solo.",
  biomarker_not_found: "Uno de los análisis ya no está en la lista. Recargá la página.",
  biomarker_exists: "Ese análisis ya está en la lista, quizás con otro nombre. Buscalo ahí.",
  // Medicación
  visit_not_found: "No encontramos esa visita.",
  visit_changed: "Esta visita se modificó en otra pestaña o dispositivo.",
  visit_not_deleted: "Esa visita ya no está eliminada. Recargá la página.",
  visit_date_in_future: "La fecha de la visita no puede ser posterior a hoy.",
  duplicate_medication: "Hay un medicamento repetido. Dejá uno solo.",
  // Lectura con IA
  ai_daily_limit: "Llegaste al máximo de lecturas por hoy. Tus archivos quedan guardados.",
  ai_unavailable: "El servicio de lectura no está respondiendo. Probá de nuevo más tarde.",
  ai_quota_exceeded: "Se terminó el cupo de lecturas de hoy. Probá de nuevo mañana.",
  ai_invalid_response: "La lectura no salió bien. Probá de nuevo.",
  interrupted: "La lectura se cortó. Probá de nuevo.",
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
