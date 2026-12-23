import type { Level } from "./types";

const LEVEL_LABEL: Record<Level, string> = { low: "Bajo", normal: "Normal", high: "Alto" };

export function levelLabel(level: Level | null): string {
  return level ? LEVEL_LABEL[level] : "Sin referencia";
}

export function isOutOfRange(level: Level | null | undefined): boolean {
  return level === "low" || level === "high";
}
