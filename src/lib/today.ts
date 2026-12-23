/** Hoy en la zona horaria del usuario, con el formato de `<input type="date">`. */
export function today(): string {
  return new Intl.DateTimeFormat("en-CA").format(new Date());
}
