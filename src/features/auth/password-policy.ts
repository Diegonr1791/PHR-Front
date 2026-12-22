/**
 * Política de contraseñas, la misma que aplica la API (`app/core/passwords.py`). Se repite acá
 * solo para avisar antes de enviar: la que decide es siempre la API, con `weak_password`.
 */

export const PASSWORD_HINT = "Mínimo 10 caracteres, con al menos una letra y un número.";

const MIN_LENGTH = 10;
// bcrypt solo usa los primeros 72 bytes, y la API rechaza las más largas.
const MAX_BYTES = 72;

export function isStrongPassword(password: string): boolean {
  return (
    password.length >= MIN_LENGTH &&
    new TextEncoder().encode(password).length <= MAX_BYTES &&
    /\p{L}/u.test(password) &&
    /\d/.test(password)
  );
}
