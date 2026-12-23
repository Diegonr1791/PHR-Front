import { formatSize } from "./format";
import type { StudyFile, StudyRef } from "./types";

export const MAX_FILES = 10;
const MAX_FILE_MB = 20;
const EXTENSION = /\.(pdf|jpe?g|png|webp)$/i;
export const ACCEPTED_TYPES = ".pdf,.jpg,.jpeg,.png,.webp";

/** Un archivo de la pantalla: elegido (`file`), guardado en el servidor (`savedId`) o ambos. */
export type StudyItem = {
  key: string;
  name: string;
  size: number;
  file: File | null;
  savedId: string | null;
  /** Porcentaje subido, mientras se está subiendo. */
  progress: number | null;
  problem: string | null;
  /** Otro estudio que ya tiene este mismo archivo. */
  duplicateOf: StudyRef | null;
};

/**
 * Control rápido antes de subir. El servidor vuelve a controlar, y mira el contenido y no el
 * nombre.
 */
export function findProblem(file: File): string | null {
  if (!EXTENSION.test(file.name)) {
    return "Este formato no sirve: usá PDF, JPG, PNG o WEBP. Quitalo para continuar.";
  }
  if (file.size === 0) return "El archivo está vacío. Quitalo para continuar.";
  if (file.size > MAX_FILE_MB * 1024 * 1024) {
    return `Pesa ${formatSize(file.size)} y el máximo es ${MAX_FILE_MB} MB. Quitalo para continuar.`;
  }
  return null;
}

export function itemFromFile(file: File): StudyItem {
  return {
    key: `${file.name}-${file.size}-${file.lastModified}`,
    name: file.name,
    size: file.size,
    file,
    savedId: null,
    progress: null,
    problem: findProblem(file),
    duplicateOf: null,
  };
}

export function itemFromSaved(saved: StudyFile): StudyItem {
  return {
    key: saved.id,
    name: saved.original_name,
    size: saved.size_bytes,
    file: null,
    savedId: saved.id,
    progress: null,
    problem: null,
    duplicateOf: null,
  };
}

/**
 * Archivos que llegaron al servidor aunque la respuesta se haya perdido: se dan por guardados,
 * para no subirlos dos veces al reintentar.
 */
export function matchSaved(items: StudyItem[], saved: StudyFile[]): StudyItem[] {
  const free = saved.filter((file) => !items.some((item) => item.savedId === file.id));
  return items.map((item) => {
    if (item.savedId) return item;
    const index = free.findIndex(
      (file) => file.original_name === item.name && file.size_bytes === item.size,
    );
    const [found] = index >= 0 ? free.splice(index, 1) : [];
    return found ? { ...item, savedId: found.id } : item;
  });
}
