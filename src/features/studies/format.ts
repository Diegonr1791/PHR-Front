import type { StudyRef } from "./types";

/** "2026-06-10" -> "10/06/2026". Sin `Date`: es un día, y la zona horaria lo correría. */
export function formatStudyDate(isoDate: string): string {
  return isoDate.split("-").reverse().join("/");
}

const longDateFormat = new Intl.DateTimeFormat("es-AR", { dateStyle: "long", timeZone: "UTC" });

/** "2026-06-10" -> "10 de junio de 2026", o `null` si no es una fecha. */
export function formatLongDate(isoDate: string): string | null {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? null : longDateFormat.format(date);
}

const sizeFormat = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 });

export function formatSize(bytes: number): string {
  const kilobytes = bytes / 1024;
  if (kilobytes < 1024) return `${Math.max(1, Math.round(kilobytes))} KB`;
  return `${sizeFormat.format(kilobytes / 1024)} MB`;
}

/** "del 10/06/2026 de Laboratorio Ejemplo", con lo que se sepa del estudio. */
export function describeStudy({ study_date, laboratory }: StudyRef): string {
  return [study_date && `del ${formatStudyDate(study_date)}`, laboratory && `de ${laboratory}`]
    .filter(Boolean)
    .join(" ");
}
